# deploy/ — runbook v2: the achin.uk CMS server

Verified 2026-12-03. Design and decisions: `../AGENTS.md` › Part 2 › [Platform] Deployment.

## 0. What this is, and the rules

One AWS EC2 server runs PocketBase 0.40.6 behind Caddy on `api.achin.uk`.
Ubuntu 26.04 LTS, arm64, `t4g.small`, 20 GiB encrypted disk, no Docker.
The public site (achin.uk) is on Netlify. The server only handles Achin's editing and the site build.

Files in this folder:

| File              | What it does                                              |
| ----------------- | --------------------------------------------------------- |
| `cloud-init.yaml` | Builds the whole server on first boot. This is the recipe. |
| `check-server.sh` | Read-only check from inside the server. PASS/FAIL lines.   |
| `check-aws.sh`    | Read-only check of the AWS settings. Needs `aws login`.    |

Rules:

- **This repo is public.** No secrets, no IP addresses, no AWS IDs in any file. Use `<PLACEHOLDERS>`.
  Section 2 shows the command that finds each value.
- **Never put a secret in user data.** Any process on the server can read it.
  Secrets go in `/etc/pocketbase/env` (root-only) after boot.
- **The owner must say OK** before any change to the server, DNS or Netlify.
- A broken server is replaced from `cloud-init.yaml`, not hand-fixed.
- Superuser work only through the SSH tunnel (section 5). Never on the internet.
- Never type a password on a command line. Use the dashboard.

Placeholders used below:

| Placeholder        | How to find it                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `<REGION>`         | `aws configure get region` (production: `ap-northeast-1`)                                       |
| `<KEY>`            | Your key file name, `~/.ssh/<KEY>` (for example `achin-api`)                                    |
| `<AMI_ID>`         | The `describe-images` command in section 2                                                      |
| `<SUBNET_ID>`      | `aws ec2 describe-subnets --filters Name=default-for-az,Values=true --query 'Subnets[].[SubnetId,AvailabilityZone]' --output text` |
| `<SG_ID>`          | `aws ec2 describe-security-groups --filters Name=group-name,Values=achin-api --query 'SecurityGroups[0].GroupId' --output text` |
| `<VPC_ID>`         | `aws ec2 describe-vpcs --filters Name=is-default,Values=true --query 'Vpcs[0].VpcId' --output text` |
| `<INSTANCE_ID>`    | `aws ec2 describe-instances --filters Name=tag:Name,Values=achin-api Name=instance-state-name,Values=running --query 'Reservations[].Instances[].InstanceId' --output text` |
| `<EIP_ALLOC_ID>`   | `aws ec2 describe-addresses --query 'Addresses[].[AllocationId,PublicIp,InstanceId]' --output text` |
| `<SERVER_IP>`      | The Elastic IP: same command, `PublicIp` column                                                 |
| `<OWNER_IP>`       | `curl -s https://checkip.amazonaws.com` (your current home IP)                                  |
| `<DATE>`           | Today as `YYYY-MM-DD`                                                                           |

## 1. Secrets inventory

None of these is in the repo. Keep a copy of each in the owner's password manager.

| Secret                          | Where it lives                              | Is it in the PocketBase backup? | Where the other copy lives        |
| ------------------------------- | ------------------------------------------- | ------------------------------- | --------------------------------- |
| SSH private key (`~/.ssh/<KEY>`)| The owner's Mac                             | No                              | Password manager (encrypted)      |
| Netlify build hook URL          | `/etc/pocketbase/env` (root-only, 0600)     | **No**                          | Password manager                  |
| Owner superuser password        | Hash in `pb_data`                           | Yes (hash)                      | Password manager                  |
| Achin's login password          | Hash in `pb_data`                           | Yes (hash)                      | Password manager; given in person |
| R2 access keys (later)          | PocketBase settings (in `pb_data`)          | Yes                             | Password manager                  |
| AWS CLI login                   | `aws login` session on the Mac              | No                              | The owner's AWS account           |
| Netlify account / env values    | Netlify                                     | No                              | Netlify                           |
| Backup archives (Mac copies)    | `pocketbase/pb_data/backups/server/<DATE>/` | They are the backup             | Git-ignored, never committed      |

Notes:

- Backups hold password hashes and original photos with GPS. Treat every copy as private.
- `/etc/pocketbase/env` is **not** in any backup. On a new server you recreate it (section 7B).
- On an account move, rotate the build hook and the R2 keys (section 11).
- `never git add -f` anything under `pocketbase/pb_data/`.

## 2. Launch a server

Run on the owner's Mac. Needs the AWS CLI, signed in: `aws login`. Check which account you are in first:

```bash
aws sts get-caller-identity --query Account --output text
```

### 2.1 SSH key (once per key)

```bash
ssh-keygen -t ed25519 -a 64 -f ~/.ssh/<KEY> -C achin-api
```

Use a passphrase. Add it to the Mac keychain: `ssh-add --apple-use-keychain ~/.ssh/<KEY>`.

Add to `~/.ssh/config` (after the server is verified, step 2.6):

```
Host achin-api
    HostName <SERVER_IP>
    User achin
    IdentityFile ~/.ssh/<KEY>
    IdentitiesOnly yes
```

Never use `ForwardAgent`. No private key goes on the server.

### 2.2 User data

```bash
sed "s|- REPLACE_WITH_YOUR_PUBLIC_KEY|- $(cat ~/.ssh/<KEY>.pub)|" deploy/cloud-init.yaml > ~/achin-user-data.yaml && grep -c ssh-ed25519 ~/achin-user-data.yaml
```

It must print `1`. This file is in your home folder, not in the repo.

### 2.3 Encryption, image, network

```bash
aws ec2 enable-ebs-encryption-by-default
aws ec2 describe-images --owners 099720109477 \
  --filters "Name=name,Values=ubuntu/images/hvm-ssd-gp3/ubuntu-resolute-26.04-arm64-server-*" \
  --query 'sort_by(Images,&CreationDate)[-1].ImageId' --output text
```

The second command prints `<AMI_ID>`. Use the default VPC (`<VPC_ID>`) and one default subnet (`<SUBNET_ID>`).

Security group, once per account (22 from you only; 80 and 443 from everyone):

```bash
aws ec2 create-security-group --group-name achin-api --description "achin.uk CMS" --vpc-id <VPC_ID>
aws ec2 authorize-security-group-ingress --group-id <SG_ID> --protocol tcp --port 22  --cidr <OWNER_IP>/32
aws ec2 authorize-security-group-ingress --group-id <SG_ID> --protocol tcp --port 80  --cidr 0.0.0.0/0
aws ec2 authorize-security-group-ingress --group-id <SG_ID> --protocol tcp --port 443 --cidr 0.0.0.0/0
```

Key pair: the SSH key comes from user data, so no EC2 key pair is needed.
The **AWS security group is the only thing that limits SSH to your IP.** ufw keeps port 22 open on purpose
(see section 12, owner IP changed). If you change the IP, change the security group.

### 2.4 Launch

```bash
aws ec2 run-instances \
  --image-id <AMI_ID> --instance-type t4g.small \
  --subnet-id <SUBNET_ID> --security-group-ids <SG_ID> --associate-public-ip-address \
  --block-device-mappings '[{"DeviceName":"/dev/sda1","Ebs":{"VolumeSize":20,"VolumeType":"gp3","Encrypted":true,"DeleteOnTermination":true}}]' \
  --metadata-options HttpTokens=required,HttpPutResponseHopLimit=2,HttpEndpoint=enabled \
  --credit-specification CpuCredits=standard \
  --disable-api-termination \
  --user-data file://$HOME/achin-user-data.yaml \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=achin-api}]' 'ResourceType=volume,Tags=[{Key=Name,Value=achin-api}]'
```

**The hop limit must be 2.** With 1, Ubuntu 26.04's cloud-init cannot reach the metadata service.
It then ignores user data and makes a keyless `ubuntu` user. You cannot log in. Replace the server.

No IAM role. No `--key-name`.

### 2.5 Wait, then verify the host key

Wait for the build to finish (about 3 to 5 minutes). Repeat until this prints a line:

```bash
aws ec2 get-console-output --instance-id <INSTANCE_ID> --latest --output text | grep "cloud-init finished after"
```

**Do this before moving the Elastic IP.** Then attach the Elastic IP (allocate one the first time):

```bash
aws ec2 allocate-address --domain vpc
aws ec2 associate-address --instance-id <INSTANCE_ID> --allocation-id <EIP_ALLOC_ID>
```

Verify the host key. Without this, a stranger could answer on the IP.

```bash
ssh-keygen -R <SERVER_IP>
aws ec2 get-console-output --instance-id <INSTANCE_ID> --latest --output text | grep ED25519
ssh-keyscan -t ed25519 <SERVER_IP> | ssh-keygen -lf -
```

The two ED25519 fingerprints (`SHA256:...`) must match. Only then add the `Host achin-api` block from 2.1 and connect:

```bash
ssh achin-api
```

### 2.6 If you need to re-run cloud-init

cloud-init runs **once per instance**. To run it again on the same instance: on the server
`sudo cloud-init clean --logs`, then stop the instance, edit its user data, start it.
Usually it is simpler to terminate and launch a new server.

## 3. Check a server

```bash
ssh achin-api 'bash -s' < deploy/check-server.sh
deploy/check-aws.sh
```

`check-aws.sh` needs `aws login` and defaults to the server behind `ssh achin-api`. You can pass an instance id.
Expected: every line PASS, except the IPv6 line (IPv6 is added later). Run both after every launch, after every move
and after an AWS change.

Also read the build log on a new server:

```bash
ssh achin-api 'cloud-init status --long; sudo tail -3 /var/log/achin-provision.log'
```

## 4. Update code, copy data

PocketBase reads `pb_migrations/`, `pb_hooks/` and `pb_data/` under `/srv/achin`.
cloud-init only makes the empty folders. You copy the contents from the Mac.

Run from `achin.uk/pocketbase/` on the Mac. **Back up first (section 6.3)** if the server holds real data.

```bash
ssh achin-api 'sudo systemctl stop pocketbase'
rsync -az --delete --rsync-path='sudo rsync' pb_migrations/ achin-api:/srv/achin/pb_migrations/
rsync -az --delete --rsync-path='sudo rsync' pb_hooks/ achin-api:/srv/achin/pb_hooks/
```

Code only (normal update) stops here. Copy data only for a first fill or a restore:

```bash
rsync -az --delete --rsync-path='sudo rsync' --exclude=backups/ --exclude='auxiliary.db*' pb_data/ achin-api:/srv/achin/pb_data/
```

Never use `--delete` on `pb_data/` from a dev copy once the server holds Achin's real edits.

Then fix owners, start, and wait for health:

```bash
ssh achin-api 'sudo chown -R pocketbase:pocketbase /srv/achin && sudo systemctl start pocketbase'
ssh achin-api 'curl -s --retry 20 --retry-connrefused --retry-delay 1 http://127.0.0.1:8090/api/health'
```

Expected: `{"message":"API is healthy.","code":200,"data":{}}`.

PocketBase applies new migrations when it starts. Test a new migration on a copy of the server data first
(run the same PocketBase version on the Mac, on port 8091).

### Caddy site change on a running server

cloud-init only applies on a new server. To change the Caddy site file on a live one:

```bash
scp <YOUR_EDITED_SITE_FILE> achin-api:/tmp/api.achin.uk.caddy   # the api.achin.uk block from cloud-init.yaml, edited
ssh achin-api 'sudo install -m 0644 /tmp/api.achin.uk.caddy /etc/caddy/sites/api.achin.uk.caddy'
ssh achin-api 'sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile && sudo systemctl reload caddy'
```

Keep `deploy/cloud-init.yaml` in step with the live file, so the next new server matches.

## 5. Accounts

All account work is in the PocketBase dashboard through an SSH tunnel. Never on a command line.

```bash
ssh -N -L 18090:127.0.0.1:8090 achin-api
```

Leave it running. Open http://127.0.0.1:18090/_/ in a browser. The internet cannot reach this page (Caddy answers 404).

1. First login of a new server: the dashboard asks you to create a superuser. Create the **owner superuser** (in `_superusers`). Use a password-manager password.
2. Collection `users`: add **Achin** with role `artist`. Give him the password in person. Check that he can log in at `/admin`.
3. Delete the dev superuser (in `_superusers`) and the test editor (in `users`). Only real accounts remain.
4. Save every password in the password manager.

Security model (so you know what not to undo):

- Caddy answers 404 for the dashboard, superuser routes (by name and by id `pbc_3142635823`), collection management
  (`@collectionManagement`), settings, backups, logs, crons and batch.
- PocketBase hooks refuse a superuser login that came through Caddy, **and** any superuser-token request that carries
  `X-Forwarded-For` (403). So a token from the tunnel cannot be reused on the internet.
- The dashboard works only through the tunnel.

## 6. Backups

### 6.1 Stopgap (until Achin's first edit)

Owner decision 2026-12-03. Two parts:

1. PocketBase daily backup on the server's own disk. In the dashboard (tunnel): Settings › Backups, cron `0 19 * * *`
   (03:00 Taiwan), keep **7**. The server reboots for updates at 20:00 UTC, an hour after.
2. A weekly copy to the Mac (6.3).

This does **not** survive losing the server or the AWS account.

### 6.2 After Achin's first edit: R2

Do this right after his first edit works (go-live step 13). Needs a Cloudflare account.

1. Create a **private** R2 bucket. Never make it public.
2. Create an API token scoped to that one bucket only (read and write). Save the keys in the password manager.
3. In the dashboard: Settings › Backups › S3 storage: enter the endpoint, bucket and keys. Test the connection.
4. Keep **14**, cron `0 19 * * *`.
5. Check that the first backup object appears in the bucket.
6. **Restore drill** (section 7B on the Mac or a throwaway server). It passes when the restored copy opens with the
   right works count and Achin can log in. Delete the local restore copy afterwards.

A backup that was never restored is not a backup. Repeat the drill before any account move.

### 6.3 Pull a copy to the Mac

The login user cannot list `/srv/achin`, so no globs. Run on the Mac, from `achin.uk/`:

```bash
mkdir -p pocketbase/pb_data/backups/server/<DATE>
ssh achin-api 'sudo sh -c "cd /srv/achin/pb_data && tar -czf - --exclude=./backups ."' > pocketbase/pb_data/backups/server/<DATE>/pb_data.tar.gz
tar -tzf pocketbase/pb_data/backups/server/<DATE>/pb_data.tar.gz | head
```

That folder is git-ignored. It holds password hashes and GPS originals. Never `git add -f` it.
Check `git status` shows nothing new afterwards.

## 7. Restore

Both paths need the same PocketBase version as the backup (0.40.6).

### A. Onto this server, through the dashboard

Use when the server is fine but data is wrong.

1. Open the tunnel (section 5) and the dashboard.
2. Settings › Backups: pick a backup, Restore. (Or upload a `.zip` you pulled earlier.)
3. PocketBase restarts. Check `/api/health`, the works count, and Achin's `/admin` login.

The restore replaces `pb_data` only. It does not touch `pb_migrations`, `pb_hooks` or `/etc/pocketbase/env`.

### B. Onto a brand-new server, from a pb_data archive

Use when the server or the account is lost. A new server has no superuser and no backup settings, so the dashboard
path does not work yet.

1. Launch and check a new server (sections 2 and 3). Do **not** create a superuser: the restored data has them.
2. Get the archive: a Mac copy (6.3), or download the R2 backup and unzip it. You need the contents of `pb_data`
   (`data.db`, `storage/`, hidden folders).
3. Stop PocketBase and copy the data and code (run from `achin.uk/pocketbase/`; replace `<PB_DATA_DIR>` with the
   folder you unpacked, trailing slash kept):

   ```bash
   ssh achin-api 'sudo systemctl stop pocketbase'
   rsync -az --delete --rsync-path='sudo rsync' --exclude=backups/ --exclude='auxiliary.db*' <PB_DATA_DIR>/ achin-api:/srv/achin/pb_data/
   rsync -az --delete --rsync-path='sudo rsync' pb_migrations/ achin-api:/srv/achin/pb_migrations/
   rsync -az --delete --rsync-path='sudo rsync' pb_hooks/ achin-api:/srv/achin/pb_hooks/
   ssh achin-api 'sudo chown -R pocketbase:pocketbase /srv/achin'
   ```

   `pb_migrations` and `pb_hooks` come from the repo (`master`), not from the backup.
4. Recreate `/etc/pocketbase/env` (it is not in any backup). Paste the build hook URL from the password manager:

   ```bash
   ssh -t achin-api 'sudoedit /etc/pocketbase/env'
   ```

   Set `NETLIFY_BUILD_HOOK=<the URL>`. File stays 0600, owner root.
5. Start and check:

   ```bash
   ssh achin-api 'sudo systemctl restart pocketbase'
   ssh achin-api 'curl -s --retry 20 --retry-connrefused --retry-delay 1 http://127.0.0.1:8090/api/health'
   ```

6. Verify more than the count: works count, one original file, Achin's `/admin` login (through DNS once it points here),
   and `ssh achin-api 'bash -s' < deploy/check-server.sh`.
7. Then switch DNS (section 8).

## 8. DNS, HTTPS, outside security tests

DNS is Netlify DNS (registrar: Gandi). Do this **only after** the Phase 1 code is on the server (section 4) and the
real accounts exist (section 5). Until `api` has a record, nothing is reachable.

1. In Netlify DNS: `api` **A** record → `<SERVER_IP>`. Add an AAAA record only when IPv6 is added later.
   Before a planned move, lower the TTL a day ahead.
2. Port 80 must be open (it is, in the security group). Caddy gets the certificate by itself.
   If it already ran before the record existed, restart it:

   ```bash
   ssh achin-api 'sudo systemctl restart caddy; sudo journalctl -u caddy -n 30 --no-pager'
   ```

3. Outside tests. Run from the Mac, **not** through the tunnel. Expected results are in the comments:

   ```bash
   curl -s https://api.achin.uk/api/health                                   # 200, healthy
   curl -sI https://api.achin.uk/api/health | grep -i strict-transport       # HSTS header present
   for p in /_/ /_ /api/collections /api/collections/_superusers \
            /api/collections/_superusers/records /api/collections/pbc_3142635823 \
            /api/collections/import /api/collections/meta/x /api/collections/users \
            /api/collections/users/truncate /api/settings /api/backups /api/logs /api/crons /api/batch \
            /API/Settings /api/settings/ /api/%62ackups /_%2f; do
     printf '%s  ' "$p"; curl -s -o /dev/null -w '%{http_code}\n' "https://api.achin.uk$p"
   done                                                                      # every line: 404
   ```

   Anonymous original file: take a work's record id and original filename from the dashboard (tunnel), then:

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' "https://api.achin.uk/api/files/<COLLECTION>/<RECORD_ID>/<ORIGINAL_FILE>"   # 404
   ```

4. Superuser token with `X-Forwarded-For` → 403. Log in through the tunnel in the dashboard, copy the token,
   then (token stays in your shell only, never in a file):

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' -H "Authorization: <SUPERUSER_TOKEN>" -H "X-Forwarded-For: 203.0.113.9" http://127.0.0.1:18090/api/collections/users/records   # 403
   ```

5. Rate limit: a burst of wrong logins as `users` must give 429 for you, not for everyone. Check Achin can still log in
   right after.
6. Also run `ssh achin-api 'bash -s' < deploy/check-server.sh` and `deploy/check-aws.sh`.

## 9. Netlify go-live

Owner and agent together. Needs section 8 done and passing.

1. Netlify › Site configuration › Build & deploy: link the GitHub repo, branch `master`.
   Turn **deploy previews and branch deploys off**.
2. Environment variable `PUBLIC_PB_URL` = `https://api.achin.uk`, scopes **Builds and Functions** (the `/admin`
   function needs it at run time).
3. Create a build hook (Build hooks). Save its URL in the password manager.
4. Put the URL on the server and restart:

   ```bash
   ssh -t achin-api 'sudoedit /etc/pocketbase/env'
   ssh achin-api 'sudo systemctl restart pocketbase'
   ```

   Set `NETLIFY_BUILD_HOOK=<the URL>`. Never print this file in a shared place.
5. Run the first CMS build: Netlify › Deploys › Trigger deploy. It exports from the live API, so section 8 must work.
6. Verify the built site does not call the server:

   ```bash
   curl -s https://achin.uk/gallery | grep -c api.achin.uk     # must print 0
   ```

   Also check `/admin` loads and its security headers are present.
7. Only now set `REQUIRE_CMS_BUILD=1` in the Netlify UI (Environment variables). **Never in `netlify.toml`.**
   Trigger one more deploy to prove it passes.
8. Achin's iPhone test: he edits one title in `/admin`; it is live on achin.uk in about 5 minutes.
9. Then: the uptime ping (section 12) and R2 backups (section 6.2).

## 10. Rollback

Site problem after a deploy:

1. Netlify › Deploys: open the last good deploy, **Publish deploy**. This takes effect at once.
2. Lock auto-publishing (Deploys › Stop auto publishing) while you revert the change in git.
3. Unlock when the fix is on `master`, then trigger a deploy.

Server problem: restore (section 7). Bad Caddy change: put back the old site file, `caddy validate`, reload.
Bad migration: stop PocketBase, restore the pre-update archive (section 7B, steps 3 to 5).

## 11. Move to another AWS account

Deadline: the Tokyo account's credits end about **2027-03-16**. Start by mid-February.
Assume a **new Elastic IP**. Do not rely on moving one between accounts. Keep the old server running until the end.

1. **Back up first.** Finish R2 and a passed restore drill (6.2). Pull a fresh Mac copy (6.3).
2. `aws login` to the **new** account. Check with `aws sts get-caller-identity`.
3. `aws ec2 enable-ebs-encryption-by-default` (section 2.3).
4. Find the Ubuntu 26.04 arm64 `<AMI_ID>` in the new account and region (section 2.3). The old id does not work.
5. Create the security group in the new account (22 from `<OWNER_IP>/32`; 80 and 443 open).
6. SSH key: reuse the same key (it is in user data, so no import is needed) or make a new one (2.1).
7. Make the user data (2.2) and **launch** (2.4). Wait for "cloud-init finished after" (2.5).
8. Attach the new Elastic IP, verify the host key (2.5), `ssh-keygen -R` the old entries, add `~/.ssh/config`.
9. Run both checks (section 3).
10. **Restore**: pb_data from the archive, migrations and hooks from the repo (section 7B steps 2 to 5).
11. Recreate `/etc/pocketbase/env`. **Make a new Netlify build hook** and delete the old one. Rotate the R2 keys.
12. Test through the tunnel: health, works count, Achin's login, one original file.
13. Lower the `api` TTL a day ahead. Then point the `api` A record to the new IP. Restart Caddy (8.2).
14. Run the outside tests (8.3 to 8.5), trigger a Netlify build (9.5), and test an edit from Achin's account.
15. Set up R2 backup on the new server (6.2) and run `deploy/check-aws.sh <INSTANCE_ID>` against the new account.
16. **Only then retire the old server**, with the **old account's** credentials:

    ```bash
    aws ec2 modify-instance-attribute --instance-id <OLD_INSTANCE_ID> --no-disable-api-termination
    aws ec2 terminate-instances --instance-ids <OLD_INSTANCE_ID>
    aws ec2 release-address --allocation-id <OLD_EIP_ALLOC_ID>
    ```

    Termination deletes the disk. Keep the last Mac archive for a few weeks.

## 12. Day to day

**Updates.** Security updates install by themselves (Caddy too). The server reboots when needed, at 20:00 UTC
(04:00 Taiwan). Nothing to do.

**PocketBase upgrade.**

1. Read the release notes. Test the new version on a copy of the server data on the Mac first.
2. In `deploy/cloud-init.yaml`, change `VERSION` and **both** SHA256 values (arm64 and amd64) in the installer, from the
   release's `checksums.txt`. Commit.
3. Back up (6.3). On the server, put the installer in place and run it:

   The installer is a script inside `cloud-init.yaml` (copied to `/usr/local/sbin`). Edit the server copy to match:

   ```bash
   ssh -t achin-api 'sudoedit /usr/local/sbin/install-pocketbase.sh'   # same VERSION and SHA256 values
   ssh achin-api 'sudo /usr/local/sbin/install-pocketbase.sh && sudo systemctl restart pocketbase'
   ```

4. Check health, then `check-server.sh` (it expects the pinned version; update its plan line in the same change).

**Owner IP changed.** SSH only works from the security group's `/32`. Update the security group (the AWS console is the way in
if you are locked out):

```bash
aws ec2 describe-security-groups --group-ids <SG_ID> --query 'SecurityGroups[0].IpPermissions[?FromPort==`22`]'
aws ec2 revoke-security-group-ingress --group-id <SG_ID> --protocol tcp --port 22 --cidr <OLD_OWNER_IP>/32
aws ec2 authorize-security-group-ingress --group-id <SG_ID> --protocol tcp --port 22 --cidr <OWNER_IP>/32
```

Do **not** restrict port 22 in ufw to one address. A home-IP change would then lock the owner out, and this server has no
console access. The security group is the IP limit; fail2ban and key-only login are the second layer.

**Logs.**

```bash
ssh achin-api 'sudo journalctl -u pocketbase -n 100 --no-pager'
ssh achin-api 'sudo journalctl -u caddy -n 100 --no-pager'
ssh achin-api 'sudo tail -50 /var/log/achin-provision.log'
ssh achin-api 'sudo fail2ban-client status sshd'
```

**Monitoring.**

- Free external uptime ping on `https://api.achin.uk/api/health`, alert by email to the owner. Test it once by
  stopping PocketBase for a minute. (Self-hosted Uptime Kuma later.)
- Once a week: pull a Mac copy (6.3) while on the stopgap. After R2: check the newest object in the bucket is under
  two days old.
- Once a month: `ssh achin-api 'df -h /; uptime'` and `bash -s < deploy/check-server.sh`. The disk is 20 GiB.
- The daily backup (19:00 UTC) finishes well before the 20:00 reboot.
- Set a billing alarm in the AWS account, and keep root MFA on.

**Accepted risk.** The login user `achin` has passwordless sudo. The SSH key and the security group are the boundary.
Keep the key in the Mac keychain, never forward the agent, never leave a key on the server.

**Metadata service.** Hop limit 2 means any process on the server can read the metadata service. There is no IAM role,
so there is nothing to steal. Keep user data secret-free.

## 13. Troubleshooting

**cloud-init did not run (no `achin` login, keyless `ubuntu` user).** Almost always hop limit 1. Check:

```bash
aws ec2 describe-instances --instance-ids <INSTANCE_ID> --query 'Reservations[0].Instances[0].MetadataOptions'
```

`HttpPutResponseHopLimit` must be 2. Do not fix it by hand: terminate and launch again (section 2.4). In the console
output you will see `DataSourceNone`. Also check `grep -c ssh-ed25519 ~/achin-user-data.yaml` printed 1.

**Provisioning stopped half-way.** `cloud-init status --long` shows an error. Read
`sudo tail -50 /var/log/achin-provision.log`. The script stops at the first failed step. Replace the server.

**No HTTPS (`api.achin.uk` fails or shows a certificate error).**

1. `dig +short api.achin.uk` must give `<SERVER_IP>`. If not, fix the record and wait for the TTL.
2. Ports 80 and 443 must be open in the security group (`aws ec2 describe-security-groups --group-ids <SG_ID>`).
3. `ssh achin-api 'sudo journalctl -u caddy -n 50 --no-pager'`, then `sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile`.
4. `ssh achin-api 'sudo systemctl restart caddy'` once DNS is right (Caddy retries by itself, but restart is quick).

**Host key changed (`REMOTE HOST IDENTIFICATION HAS CHANGED`).** Expected after a new server or a new Elastic IP.
Do not just accept it. Remove the old entries, then verify against the console output (section 2.5):

```bash
ssh-keygen -R <SERVER_IP>
ssh-keygen -R achin-api
ssh-keygen -R api.achin.uk
```

If the fingerprints do not match the console output, stop and tell the owner.

**SSH times out.** Your IP changed (section 12, owner IP changed), or the instance is stopped.

**Tunnel drops when the Mac sleeps.** Normal. Close the terminal, run the `ssh -N -L 18090:127.0.0.1:8090 achin-api`
command again. Add `-o ServerAliveInterval=30` to notice a dead tunnel sooner.

**`Permission denied` from rsync.** Use `--rsync-path='sudo rsync'`; the login user cannot write `/srv/achin`.
After any copy, run `sudo chown -R pocketbase:pocketbase /srv/achin`.

**PocketBase won't start after a copy.** `sudo journalctl -u pocketbase -n 50`. Usually wrong owner, or a migration
error: restore the archive taken before the update (section 7B).
