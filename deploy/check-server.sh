#!/usr/bin/env bash
# Read-only check of a live achin.uk server against the deploy plan
# (AGENTS.md › Part 2 › Deployment). It changes nothing. Run from the repo:
#   ssh <host> 'bash -s' < deploy/check-server.sh
# PASS/FAIL lines compare with the AWS plan (Ubuntu 26.04 on t4g.small, set up
# by deploy/cloud-init.yaml); INFO lines are facts to read. On Vultr the CPU,
# instance type, disk and metadata lines differ by design.
TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H "X-aws-ec2-metadata-token-ttl-seconds: 120")
md() { curl -s -H "X-aws-ec2-metadata-token: $TOKEN" "http://169.254.169.254/latest/$1"; }
code() { curl -s -o /dev/null -w '%{http_code}' -H "X-aws-ec2-metadata-token: $TOKEN" "http://169.254.169.254/latest/$1"; }
yn() { if [ "$1" = 200 ]; then echo yes; else echo no; fi; }
ok() { if [ "$2" = "$3" ]; then echo "PASS  $1: $2"; else echo "FAIL  $1: $2   (plan: $3)"; fi; }
info() { echo "INFO  $1: $2"; }
DOC=$(md dynamic/instance-identity/document)
j() { printf '%s\n' "$DOC" | sed -n "s/.*\"$1\" *: *\"\([^\"]*\)\".*/\1/p"; }
# shellcheck source=/dev/null
. /etc/os-release
SSHD=$(sudo sshd -T 2>/dev/null)
sshd_opt() { printf '%s\n' "$SSHD" | awk -v k="$1" '$1 == k { print $2 }'; }
PORTS=$(ss -ltnH | awk '{print $4}' | sort -u)

echo "== machine"
info "OS" "$PRETTY_NAME"
ok "Ubuntu 26.04" "$([ "$ID $VERSION_ID" = "ubuntu 26.04" ] && echo yes || echo no)" yes
ok "CPU" "$(uname -m)" aarch64
ok "instance type" "$(j instanceType)" t4g.small
info "region / zone / image" "$(j region) / $(j availabilityZone) / $(j imageId)"
info "RAM (MiB)" "$(free -m | awk '/^Mem:/ {print $2}')"
ok "root disk size" "$(lsblk -dno SIZE "/dev/$(lsblk -no PKNAME "$(findmnt -no SOURCE /)" | head -1)" | tr -d ' ')" 20G
ok "swap on" "$([ -n "$(swapon --noheadings --show)" ] && echo yes || echo no)" yes
info "up since" "$(uptime -s)"

echo "== AWS side, seen from inside"
ok "metadata needs a token (IMDSv2)" "$(curl -s -o /dev/null -w '%{http_code}' http://169.254.169.254/latest/meta-data/)" 401
ok "no IAM role (404)" "$(code meta-data/iam/info)" 404
ok "public IPv4" "$(yn "$(code meta-data/public-ipv4)")" yes
ok "IPv6 address" "$(yn "$(code "meta-data/network/interfaces/macs/$(md meta-data/mac)/ipv6s")")" yes
info "security group(s)" "$(md meta-data/security-groups | tr '\n' ' ')"
info "user data, line 2" "$(if [ "$(code user-data)" = 200 ]; then md user-data | sed -n 2p; else echo none; fi)"
ok "cloud-init" "$(cloud-init status 2>/dev/null | sed -n 's/^status: //p')" done
ok "provisioning script finished" "$(sudo tail -n 1 /var/log/achin-provision.log 2>/dev/null | cut -d' ' -f1-2)" "achin-provision done"

echo "== login and network"
ok "sshd passwordauthentication" "$(sshd_opt passwordauthentication)" no
ok "sshd kbdinteractiveauthentication" "$(sshd_opt kbdinteractiveauthentication)" no
ok "sshd permitrootlogin" "$(sshd_opt permitrootlogin)" no
ok "sshd maxauthtries" "$(sshd_opt maxauthtries)" 3
info "login user and key" "$(whoami): $(awk '{print $1, $3}' ~/.ssh/authorized_keys | tr '\n' ' ')"
ok "no default ubuntu user (v2 creates only achin)" "$(id ubuntu >/dev/null 2>&1 && echo present || echo absent)" absent
info "listening TCP" "$(echo $PORTS)"
ok "PocketBase only on loopback" "$(printf '%s\n' "$PORTS" | grep ':8090$' | tr '\n' ' ' | sed 's/ $//')" 127.0.0.1:8090
ok "ufw" "$(if command -v ufw >/dev/null; then sudo ufw status | sed -n 's/^Status: //p'; else echo 'not installed'; fi)" active

echo "== services"
for s in pocketbase caddy fail2ban; do ok "$s" "$(systemctl is-active "$s" 2>/dev/null)" active; done
ok "PocketBase version" "$(/opt/pocketbase/pocketbase --version 2>/dev/null | awk '{print $3}')" 0.40.6
ok "automatic security updates" "$(systemctl is-enabled unattended-upgrades 2>/dev/null || echo off)" enabled
ok "no Docker" "$(command -v docker >/dev/null && echo installed || echo absent)" absent
