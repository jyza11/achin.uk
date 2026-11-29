#!/usr/bin/env bash
# Read-only check of the server's AWS settings against the deploy plan
# (AGENTS.md › Part 2 › Deployment). It changes nothing. Needs the AWS CLI,
# signed in (`aws login`). Run from the repo:
#   deploy/check-aws.sh [instance-id]   (default: the server behind `ssh achin-api`)
# Region: $AWS_REGION, else ap-northeast-1 (Tokyo). /32 addresses are masked.
export AWS_REGION="${AWS_REGION:-ap-northeast-1}"
I="${1:-}"
if [ -z "$I" ]; then
	IP=$(ssh -G achin-api 2>/dev/null | awk '$1 == "hostname" { print $2 }')
	I=$(aws ec2 describe-instances --filters "Name=ip-address,Values=$IP" --query 'Reservations[0].Instances[0].InstanceId' --output text)
fi
q() { aws ec2 describe-instances --instance-ids "$I" --query "Reservations[0].Instances[0].$1" --output text; }
ok() { if [ "$2" = "$3" ]; then echo "PASS  $1: $2"; else echo "FAIL  $1: $2   (plan: $3)"; fi; }
info() { echo "INFO  $1: $2"; }
yn() { if [ -n "$1" ] && [ "$1" != None ]; then echo yes; else echo no; fi; }

echo "== $I in $AWS_REGION"
IMG=$(aws ec2 describe-images --image-ids "$(q ImageId)" --query 'Images[0].Name' --output text)
info "image" "$IMG"
ok "Ubuntu 26.04 Arm image" "$([[ "$IMG" == *26.04*arm64* ]] && echo yes || echo no)" yes
ok "instance type" "$(q InstanceType)" t4g.small
ok "IMDSv2 required" "$(q MetadataOptions.HttpTokens)" required
ok "metadata hop limit" "$(q MetadataOptions.HttpPutResponseHopLimit)" 1
ok "IAM role" "$(q IamInstanceProfile.Arn)" None
ok "CPU credits" "$(aws ec2 describe-instance-credit-specifications --instance-ids "$I" --query 'InstanceCreditSpecifications[0].CpuCredits' --output text)" standard
ok "termination protection" "$(aws ec2 describe-instance-attribute --instance-id "$I" --attribute disableApiTermination --query 'DisableApiTermination.Value' --output text)" True
ok "Elastic IP" "$(yn "$(aws ec2 describe-addresses --filters "Name=instance-id,Values=$I" --query 'Addresses[0].PublicIp' --output text)")" yes
info "IPv6 address (plan: later)" "$(yn "$(q 'NetworkInterfaces[0].Ipv6Addresses[0].Ipv6Address')")"
aws ec2 describe-volumes --filters "Name=attachment.instance-id,Values=$I" --query 'Volumes[].[Size,VolumeType,Encrypted,Attachments[0].DeleteOnTermination]' --output text |
	while read -r s t e d; do ok "disk" "${s}GiB $t encrypted=$e delete-on-termination=$d" "20GiB gp3 encrypted=True delete-on-termination=True"; done
info "key pair" "$(q KeyName)"

SGS=$(q 'SecurityGroups[].GroupId' | tr '\t' ',')
info "security group (name is free; the rules below matter)" "$(aws ec2 describe-security-groups --group-ids ${SGS//,/ } --query 'SecurityGroups[].GroupName' --output text)"
RULES=$(aws ec2 describe-security-group-rules --filters "Name=group-id,Values=$SGS" --query 'SecurityGroupRules[?IsEgress==`false`].[IpProtocol,FromPort,ToPort,CidrIpv4||CidrIpv6||ReferencedGroupInfo.GroupId]' --output text | sed -E 's#[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+/32#x.x.x.x/32#g')
info "inbound rules" "$(printf '%s\n' "$RULES" | awk '{ printf "%s %s-%s from %s; ", $1, $2, $3, $4 }')"
ok "SSH closed to the world" "$(printf '%s\n' "$RULES" | awk '($1 == "-1" || ($2 <= 22 && $3 >= 22)) && ($4 == "0.0.0.0/0" || $4 == "::/0")' | grep -q . && echo open || echo closed)" closed
ok "nothing open except 22, 80, 443" "$(printf '%s\n' "$RULES" | awk '!(($2 == 22 && $3 == 22) || ($2 == 80 && $3 == 80) || ($2 == 443 && $3 == 443))' | grep -q . && echo "other ports open" || echo yes)" yes
ok "HTTPS 443 open to everyone" "$(printf '%s\n' "$RULES" | awk '$2 == 443 && $4 == "0.0.0.0/0"' | grep -q . && echo yes || echo no)" yes
