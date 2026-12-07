/* cases.js - every case on the site.
   Rule: command output is copied from my own lab runs. Where I did not save the output,
   the step says so in `note` instead of showing invented output. */

const REPO = "https://github.com/ulaskorhan/operations-technician-simulation/blob/main/";

/* Network map nodes. x and y are fractions of the drawing (0..1). */
const NODES = [
  { id: "internet", label: "Internet", kind: "cloud", x: 0.5, y: 0.08 },
  { id: "home", label: "Home router", sub: "192.168.68.1", kind: "router", x: 0.5, y: 0.3 },
  { id: "vmnat", label: "VMware NAT", sub: "192.168.182.2", kind: "firewall", x: 0.3, y: 0.5 },
  { id: "vmnet8", label: "VMnet8", sub: "192.168.182.0/24", kind: "switch", x: 0.3, y: 0.68 },
  { id: "dc01", label: "DC01", sub: ".10", kind: "server", x: 0.06, y: 0.9 },
  { id: "splunk01", label: "SPLUNK01", sub: ".20", kind: "server", x: 0.18, y: 0.9 },
  { id: "ws01", label: "WS01", sub: ".30", kind: "pc", x: 0.3, y: 0.9 },
  { id: "lnx01", label: "OPS-LNX01", sub: ".40", kind: "server", x: 0.42, y: 0.9 },
  { id: "lnx02", label: "OPS-LNX02", sub: ".41", kind: "server", x: 0.54, y: 0.9 },
  { id: "mpnat", label: "Multipass NAT", sub: "192.168.252.0/24", kind: "firewall", x: 0.82, y: 0.5 },
  { id: "mac", label: "ops-lnx01", sub: "192.168.252.2", kind: "server", x: 0.82, y: 0.9 }
];
const LINKS = [
  ["internet", "home"], ["home", "vmnat"], ["home", "mpnat"], ["vmnat", "vmnet8"],
  ["vmnet8", "dc01"], ["vmnet8", "splunk01"], ["vmnet8", "ws01"], ["vmnet8", "lnx01"], ["vmnet8", "lnx02"],
  ["mpnat", "mac"]
];
const ZONES = [
  { label: "Windows PC · VMware Workstation", x0: 0.01, x1: 0.61, y0: 0.42, y1: 1 },
  { label: "Mac · Multipass", x0: 0.68, x1: 0.96, y0: 0.42, y1: 1 }
];

const CASES = [
  {
    id: "LNX-01", node: "mac", area: "Linux", level: "Basic", status: "Solved",
    date: "2026-11-22", time: "5 min 34 s",
    title: "The website is down",
    ticket: "The website on ops-lnx01 is down.",
    skills: ["systemctl", "journalctl", "ss", "curl", "auth.log"],
    runbook: "linux/scenarios/01-service-down/runbook.md",
    broke: { cmd: "systemctl stop nginx\nsystemctl disable nginx",
      note: "The break script stops nginx and removes it from the boot list, as if someone had shut it down on purpose. The program and its config are untouched." },
    steps: [
      { title: "Confirm what the customer sees", cmd: "curl -I http://localhost",
        out: "curl: (7) Failed to connect to localhost port 80 after 0 ms: Couldn't connect to server",
        note: "No HTTP answer at all. A running web server with a problem would still answer, for example with 404 or 502." },
      { title: "Is the network fine? Test from outside, like the customer", cmd: "ping -c 4 192.168.252.2\ncurl -I http://192.168.252.2",
        out: "64 bytes from 192.168.252.2: icmp_seq=0 ttl=64 time=0.796 ms\n...\n4 packets transmitted, 4 packets received, 0.0% packet loss\n\ncurl: (7) Failed to connect to 192.168.252.2 port 80 after 1003 ms: Couldn't connect to server",
        note: "From my repeat run on 4 Dec, on the Mac. The server answers ping, so the network works. curl fails fast with error 7, not a timeout (error 28), so the server is reachable but nothing accepts connections on port 80.",
        quiz: { q: "Ping works but curl fails with error 7 after about a second. Where is the problem?", options: [
          { t: "In the network between the Mac and the server", ok: false, why: "Then ping would fail too, and curl would hang until it timed out (error 28)." },
          { t: "On the server: nothing is listening on port 80", ok: true, why: "Right. The machine is reachable, but the service is not accepting connections." },
          { t: "In DNS", ok: false, why: "We used the IP address, so DNS is not involved at all." } ] } },
      { title: "Is anything listening on port 80?", cmd: "sudo ss -tlnp | grep ':80'",
        out: "(no output)",
        note: "Nothing listens, so this is not a firewall or network problem. The web server itself is not running." },
      { title: "What state is the service in?", cmd: "systemctl status nginx --no-pager",
        out: "○ nginx.service - A high performance web server and a reverse proxy server\n     Loaded: loaded (/usr/lib/systemd/system/nginx.service; disabled; preset: enabled)\n     Active: inactive (dead)",
        note: "disabled while the preset is enabled means someone changed the default, so it would also stay down after a reboot.",
        quiz: { q: "What does inactive (dead) tell you?", options: [
          { t: "nginx crashed", ok: false, why: "A crash shows failed, usually with a red dot and an exit code." },
          { t: "nginx was stopped and is not running", ok: true, why: "Right. inactive means stopped. The journal tells you how it stopped." },
          { t: "nginx is not installed", ok: false, why: "Then systemd would say the unit could not be found." } ] } },
      { title: "Did it crash, or was it stopped?", cmd: "journalctl -u nginx --no-pager -n 20",
        out: "Nov 22 09:42:14 ops-lnx01 systemd[1]: Stopping nginx.service - A high performance web server and a reverse proxy server...\nNov 22 09:42:14 ops-lnx01 systemd[1]: nginx.service: Deactivated successfully.\nNov 22 09:42:14 ops-lnx01 systemd[1]: Stopped nginx.service - A high performance web server and a reverse proxy server.",
        note: "A clean, controlled stop: no error, no exit code." },
      { title: "Is it safe to start again?", cmd: "sudo nginx -t",
        out: "nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful",
        note: "From my repeat run on 4 Dec. The config is valid, so starting nginx will not fail on a config error." },
      { title: "Who did it?", cmd: "sudo grep nginx /var/log/auth.log | tail -5",
        out: "2026-11-22T08:33:14.791414+00:00 ops-lnx01 sudo:   ubuntu : TTY=pts/0 ; PWD=/home/ubuntu ; USER=root ; COMMAND=/usr/bin/apt install -y nginx git",
        note: "The stop is not there, because sudo logs only the command that was typed (./break.sh), not what the script runs. Searching for COMMAND finds it. Also note the time: auth.log is UTC (08:42), the journal is local time (09:42)." }
    ],
    reasoning: {
      evidence: [
        { seen: "ping: 0% packet loss", means: "The server is up and the network to it works." },
        { seen: "curl: error 7 after 1 s", means: "Refused, not timed out: the server answers, but nothing accepts connections on port 80." },
        { seen: "ss on :80: no output", means: "No process listens on port 80, and nothing else has taken the port." },
        { seen: "Active: inactive (dead)", means: "nginx is stopped. A crash would show failed." },
        { seen: "Loaded: ...; disabled", means: "It will also stay down after a reboot." },
        { seen: "journal: Deactivated successfully", means: "A clean, controlled stop with no error. Someone or something stopped it." },
        { seen: "nginx -t: test is successful", means: "The config is valid, so it is safe to start." }
      ],
      conclusion: "Network, port and config are all fine. The only fault is that nginx was stopped and disabled. Start it and turn the start at boot back on, then verify from the customer's side. In a real job I would first check the change log, in case someone stopped it on purpose.",
      tool: "The status output names nginx.service, loaded from /usr/lib/systemd/system. That makes it a systemd unit, and systemd units are controlled with systemctl. The nginx command itself only tests and reloads its own config."
    },
    cause: "nginx was stopped and disabled by a manual admin action, not by a crash or a config error.",
    fix: { cmd: "sudo systemctl enable --now nginx", out: "Created symlink /etc/systemd/system/multi-user.target.wants/nginx.service → /usr/lib/systemd/system/nginx.service.",
      note: "enable recreates the boot link, --now starts the service at once." },
    verify: { cmd: "curl -I http://localhost && sudo ./check.sh", out: "HTTP/1.1 200 OK\nServer: nginx/1.24.0 (Ubuntu)\n\n[ OK ] nginx is running\n[ OK ] nginx is enabled at boot\n[ OK ] http://localhost/ answers 200" },
    repeat: {
      date: "2026-12-04", time: "about 5 minutes of hands-on work (my estimate)",
      cmd: "sudo ss -tlnp | grep ':80'      # on ops-lnx01\ncurl -I http://192.168.252.2     # on the Mac, the customer's view",
      out: "LISTEN 0      511          0.0.0.0:80         0.0.0.0:*    users:((\"nginx\",pid=14132,fd=5),(\"nginx\",pid=14131,fd=5))\nLISTEN 0      511             [::]:80            [::]:*    users:((\"nginx\",pid=14132,fd=6),(\"nginx\",pid=14131,fd=6))\n\nHTTP/1.1 200 OK\nServer: nginx/1.24.0 (Ubuntu)\nDate: Fri, 04 Dec 2026 10:59:07 GMT",
      note: "Done from memory, this time testing from outside first (ping and curl from the Mac) and checking nginx -t before starting. check.sh gave three OK lines (output not saved)."
    }
  },
  {
    id: "LNX-02", node: "mac", area: "Linux", level: "Basic", status: "Solved",
    date: "2026-11-22",
    title: "/var is almost full",
    ticket: "Monitoring alert: /var on ops-lnx01 is almost full.",
    skills: ["df", "du", "find", "lsof", "truncate"],
    runbook: "linux/scenarios/02-disk-full/runbook.md",
    broke: { cmd: "mkdir -p /var/log/lab-app\nfallocate -l <free space minus 3%>K /var/log/lab-app/debug.log",
      note: "The break script works out how much space is free and creates one big file that fills the disk to about 97%, like a debug log left running. It always keeps at least 3% (or 300 MB) free so the system stays usable." },
    steps: [
      { title: "How full, and which filesystem?", cmd: "df -h",
        out: "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        14G   14G  415M  97% /\n/dev/sda16      891M   61M  768M   8% /boot\n/dev/sda15       98M  6.4M   92M   7% /boot/efi",
        note: "/var is part of /, so the whole root filesystem has 415 MB left. That raises the priority: services, logins and package installs can fail." },
      { title: "Which folder uses the space?", cmd: "sudo du -xh --max-depth=1 /var | sort -h",
        out: "4.0K\t/var/backups\n...\n157M\t/var/cache\n260M\t/var/lib\n12G\t/var\n12G\t/var/log",
        note: "I first read /var/backups as the culprit because it was at the top. sort -h puts the smallest first: /var/log is the 12 GB one.",
        quiz: { q: "Which folder is the problem?", options: [
          { t: "/var/backups", ok: false, why: "It is the smallest line, 4 KB. sort -h puts the biggest at the bottom." },
          { t: "/var/log", ok: true, why: "Right. 12 GB of the 12 GB total." },
          { t: "/var/lib", ok: false, why: "260 MB is normal for package data." } ] } },
      { title: "Find the big file", cmd: "sudo find /var -xdev -type f -size +100M -exec ls -lh {} \\;",
        out: "-rw-r--r-- 1 root root 12G Nov 22 10:41 /var/log/lab-app/debug.log" },
      { title: "Is a program still writing to it?", cmd: "sudo lsof /var/log/lab-app/debug.log",
        note: "No output means no process has it open. I did not save this output.",
        quiz: { q: "It is a log that a program may still be writing to. rm or truncate?", options: [
          { t: "rm", ok: false, why: "If a process still has the file open, rm only removes the name. The space stays used until the process closes it, and df still shows 97%." },
          { t: "truncate -s 0", ok: true, why: "Right for a log: the space is freed at once and the program keeps writing to the same file. Never on a database or other data file." } ] } },
      { title: "Any deleted files that are still held open?", cmd: "sudo lsof +L1",
        out: "(no output)",
        note: "From my repeat run on 6 Dec. +L1 lists open files with fewer than one name left: files someone deleted while a program still had them open. Their space is only freed when the program closes them. If one shows up, its data is still reachable at /proc/<PID>/fd/<FD>: copy it to another disk to keep it, or run truncate -s 0 on that path to free the space without restarting anything. Typical symptom: df says the disk is full but du cannot find where.",
        quiz: { q: "df says 97% full, but du cannot find the big file. What is the most likely cause?", options: [
          { t: "du is broken", ok: false, why: "du counts files by their names. A file with no name left is invisible to it, but still uses space." },
          { t: "A deleted file is still held open by a process", ok: true, why: "Right. lsof +L1 finds it. Restart the process, or truncate it through /proc/<PID>/fd/<FD>." },
          { t: "The disk is faulty", ok: false, why: "Possible in theory, but the deleted-but-open file is far more common. Check lsof +L1 first." } ] } },
      { title: "Is the content worth keeping?", cmd: "sudo head -c 300 /var/log/lab-app/debug.log | xxd | head -5",
        out: "00000000: 0000 0000 0000 0000 0000 0000 0000 0000  ................\n00000010: 0000 0000 0000 0000 0000 0000 0000 0000  ................\n00000020: 0000 0000 0000 0000 0000 0000 0000 0000  ................\n00000030: 0000 0000 0000 0000 0000 0000 0000 0000  ................\n00000040: 0000 0000 0000 0000 0000 0000 0000 0000  ................",
        note: "From my repeat run on 6 Dec. head -c reads only the first 300 bytes, so it is safe on a huge file. Only zeros: no log text to keep. tail -n 1000 would be a bad idea here, because a file without line breaks makes tail read all of it." }
    ],
    reasoning: {
      evidence: [
        { seen: "df: 97% on /", means: "/var is part of the root filesystem, so the whole system is short of space." },
        { seen: "du: /var/log is the biggest", means: "The space is in the logs, not in packages or caches." },
        { seen: "find: one 9 to 12 GB debug.log", means: "A single file explains almost all of it." },
        { seen: "lsof on the file: no output", means: "No program has it open, so deleting or emptying it frees the space at once." },
        { seen: "lsof +L1: no output", means: "No deleted files are hiding space." },
        { seen: "xxd: only zeros", means: "Nothing worth keeping, so no archive is needed." }
      ],
      conclusion: "One forgotten debug log filled the root filesystem. Empty it, check that df drops, then find out why it grew: a log level left on DEBUG, or a log that logrotate does not cover.",
      tool: "truncate -s 0 empties the file but keeps it, so it is safe even if a program is still writing to it. rm removes only the name: if the file is open, the space stays used until that program closes it."
    },
    cause: "One debug log, /var/log/lab-app/debug.log, had grown to 12 GB.",
    fix: { cmd: "sudo truncate -s 0 /var/log/lab-app/debug.log", note: "If the content may be needed, look at it first and save the end with tail -n 1000 if it is text. Output not saved." },
    verify: { cmd: "df -h /", out: "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        14G  2.4G   12G  18% /" },
    repeat: {
      date: "2026-12-06",
      cmd: "df -h /\nsudo truncate -s 0 /var/log/lab-app/debug.log\ndf -h /\nsudo ./check.sh",
      out: "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        14G   14G  415M  97% /\n\nFilesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        14G  3.6G   10G  27% /\n\n[ OK ] /var is 27% used (threshold 90%)",
      note: "Repeat run, with check.sh first to see the healthy baseline (31%). New this time: lsof +L1 for deleted-but-open files, and a look inside the file with xxd before emptying it. Between break and fix, df dropped from 97% to 94% without my doing anything; I did not find out why."
    },
    after: "PKG-01"
  },
  {
    id: "LNX-02G", node: "mac", area: "Linux", level: "Intermediate", status: "Practice",
    date: "2026-12-06",
    title: "A deleted file that still uses space",
    ticket: "Practice: df says the disk is full, but the big file is already deleted.",
    skills: ["lsof +L1", "/proc", "truncate", "kill"],
    runbook: "linux/scenarios/02-disk-full/runbook.md",
    steps: [
      { title: "Set up a ghost file on purpose", cmd: "fallocate -l 500M ~/ghost.log\nsleep 3600 >> ~/ghost.log &\nrm ~/ghost.log",
        note: "A safe test in my home folder. sleep does nothing for an hour, but >> keeps the file open for writing. Then I delete it. The df outputs before and after rm were not saved." },
      { title: "Find it", cmd: "sudo lsof +L1",
        out: "COMMAND  PID   USER   FD   TYPE DEVICE  SIZE/OFF NLINK   NODE NAME\nsleep   5868 ubuntu    1w   REG    8,1 524288000     0 346254 /home/ubuntu/ghost.log (deleted)",
        note: "sleep (PID 5868) still holds it on file descriptor 1 (stdout), open for writing. NLINK 0 means no names are left. 524288000 bytes is 500 MB.",
        quiz: { q: "What does NLINK 0 mean?", options: [
          { t: "The file is empty", ok: false, why: "The size column says 524288000 bytes. NLINK counts names, not content." },
          { t: "The file has no names left: it was deleted, but is still open", ok: true, why: "Right. The data stays until the last process closes it." },
          { t: "No process has the file open", ok: false, why: "Then lsof would not list it at all." } ] } },
      { title: "Look at it through /proc", cmd: "ls -l /proc/5868/fd/",
        out: "total 0\nlrwx------ 1 ubuntu ubuntu 64 Dec  6 15:52 0 -> /dev/pts/0\nl-wx------ 1 ubuntu ubuntu 64 Dec  6 15:52 1 -> '/home/ubuntu/ghost.log (deleted)'\nlrwx------ 1 ubuntu ubuntu 64 Dec  6 15:52 2 -> /dev/pts/0",
        note: "Every program has 0 (input), 1 (output) and 2 (errors). 0 and 2 point to my terminal, 1 to the deleted file. My mistake on the way: I typed /proc/PID/5868/fd/. PID is a placeholder to replace, not to keep. Tip: PID=5868, then use $PID." },
      { title: "Recover the content", cmd: "cp /proc/5868/fd/1 ~/ghost-recovered.log && ls -lh ~/ghost-recovered.log",
        out: "-rw-rw-r-- 1 ubuntu ubuntu 500M Dec  6 15:55 /home/ubuntu/ghost-recovered.log",
        note: "The \"deleted\" file is back as a normal file. On a full disk, copy it to another disk instead." }
    ],
    reasoning: {
      evidence: [
        { seen: "lsof +L1: sleep, 1w, NLINK 0", means: "A running process still writes to a file that has no name left." },
        { seen: "/proc/5868/fd/1 -> (deleted)", means: "The data is still reachable through the process." },
        { seen: "cp from /proc: 500M", means: "The content can be saved before freeing the space." }
      ],
      conclusion: "rm only removed the name. The space comes back when the process closes the file: either restart the process, or empty the file through /proc without any downtime.",
      tool: "truncate on /proc/<PID>/fd/<FD> empties the open file in place, so the program keeps running. A restart also works, but may need a change and a maintenance window."
    },
    cause: "A process (sleep, PID 5868) still held the deleted ghost.log open, so its 500 MB stayed in use.",
    fix: { cmd: "truncate -s 0 /proc/5868/fd/1 && df -h /", out: "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        14G  3.8G  9.7G  29% /",
      note: "The space is freed while sleep is still running." },
    verify: { cmd: "kill 5868 && sudo lsof +L1", out: "[1]+  Terminated              sleep 3600 >> ~/ghost.log",
      note: "The process is gone and lsof +L1 prints nothing: no ghost files left. pgrep sleep afterwards was also empty." }
  },
  {
    id: "PKG-01", node: "mac", area: "Linux", level: "Intermediate", status: "Solved",
    date: "2026-11-23",
    title: "apt is broken after the full disk",
    ticket: "Installing Ansible fails on ops-lnx01 with unmet dependencies.",
    skills: ["apt", "unattended-upgrades", "df"],
    runbook: "linux/scenarios/02-disk-full/runbook.md",
    steps: [
      { title: "Read the error, not just the first line", cmd: "sudo apt install ansible-core",
        out: "You might want to run 'apt --fix-broken install' to correct these.\nThe following packages have unmet dependencies:\n ansible-core : Depends: python3-resolvelib (< 1.1.0) but it is not going to be installed\n                Depends: python3-dnspython but it is not going to be installed\n linux-image-6.8.0-149-generic : Depends: linux-modules-6.8.0-149-generic but it is not going to be installed\nE: Unmet dependencies. Try 'apt --fix-broken install' with no packages (or specify a solution).",
        note: "The linux-image line has nothing to do with Ansible. An automatic kernel update ran the day before while the disk was 97% full and stopped halfway.",
        quiz: { q: "Why would a full disk break apt a day later?", options: [
          { t: "apt needs internet", ok: false, why: "Downloads worked. The error is about unmet dependencies." },
          { t: "A background update failed halfway for lack of space", ok: true, why: "Right. unattended-upgrades started a kernel install that could not finish, and apt refuses new installs until it is completed." } ] } },
      { title: "Is there space now?", cmd: "df -h /",
        out: "Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        14G  2.4G   12G  18% /" }
    ],
    cause: "A kernel update interrupted by the full disk in LNX-02 left apt in a broken state.",
    fix: { cmd: "sudo apt --fix-broken install -y\nsudo apt install -y ansible", note: "Output not saved. Ansible ran right after (see AUTO-01), which shows the install worked." },
    lesson: "A full disk can cause follow-on faults long after it is cleared. After freeing space, check packages and services too."
  },
  {
    id: "LNX-03", node: "mac", area: "Linux", level: "Basic", status: "Solved",
    date: "2026-11-23",
    title: "A config change took the site down",
    ticket: "After a colleague's change, the website on ops-lnx01 is down.",
    skills: ["nginx -t", "&&", "nano"],
    runbook: "linux/scenarios/03-config-error/runbook.md",
    broke: { cmd: "sed -i '0,/listen 80 default_server;/s//listen 80 default_server/' /etc/nginx/sites-available/default\nsystemctl restart nginx",
      note: "The break script plays the colleague: sed edits the file without opening it and removes one semicolon from the first listen line. Then it restarts nginx, which refuses to start with the broken config. nginx itself is fine. Only its config is wrong." },
    steps: [
      { title: "Test the config before restarting anything", cmd: "sudo nginx -t && sudo systemctl restart nginx && sudo ./check.sh",
        out: "2026/11/23 07:58:13 [emerg] 4863#4863: invalid parameter \"listen\" in /etc/nginx/sites-enabled/default:23\nnginx: configuration file /etc/nginx/nginx.conf test failed",
        note: "&& stopped the chain: the test failed, so no restart was tried with a broken config.",
        quiz: { q: "The error points at line 23. Where is the mistake?", options: [
          { t: "Line 23", ok: false, why: "Line 23 is fine on its own." },
          { t: "Line 22", ok: true, why: "Right. nginx reads until it meets a ;. Without one at the end of line 22, it reads 22 and 23 as one directive, so the second listen is an invalid parameter." } ] } }
    ],
    cause: "A missing ; at the end of listen 80 default_server on line 22.",
    fix: { cmd: "sudo nano -l +22 /etc/nginx/sites-available/default\nsudo nginx -t && sudo systemctl restart nginx", note: "sites-enabled/default is a link to sites-available/default: the same file." },
    verify: { note: "Output not saved. Later that morning the Ansible run's nginx -t task returned ok (AUTO-01)." },
    repeat: {
      date: "2026-12-07",
      cmd: "sudo nginx -t                  # find the error\nsudo nano +22 /etc/nginx/sites-enabled/default   # add the missing ;\nsudo nginx -t && sudo systemctl restart nginx && sudo ./check.sh",
      out: "2026/12/07 10:26:35 [emerg] 3036#3036: invalid parameter \"listen\" in /etc/nginx/sites-enabled/default:23\nnginx: configuration file /etc/nginx/nginx.conf test failed\n\nnginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful\n[ OK ] nginx config syntax is valid\n[ OK ] nginx is running\n[ OK ] http://localhost/ answers 200",
      note: "Two honest details. First, break.sh refused to run: I had not run restore.sh after the first run on 23 Nov, so the old backup was still there. Running restore.sh first fixed that, which taught me to always clean up after a ticket. Second, right after the fix in nano I restarted nginx before testing. It worked because the fix was right, but the safe order is test first, then restart, as in the last line above. Afterwards restore.sh ran cleanly: config restored from the backup, nginx -t ok, nginx active."
    }
  },
  {
    id: "AUTO-01", node: "mac", area: "Automation", level: "Intermediate", status: "Solved",
    date: "2026-11-23",
    title: "Deploy nginx with Ansible, safely",
    ticket: "Change: deploy the standard nginx site config and index page to ops-lnx01.",
    skills: ["ansible-playbook", "--check --diff", "handlers", "idempotency"],
    runbook: "docs/lab-journal.md",
    steps: [
      { title: "Dry run first: what would change?", cmd: "ansible-playbook playbooks/nginx.yml --limit ops-lnx01 --check --diff",
        out: "TASK [Deploy the index page] ***\n+<h1>ops-lnx01</h1>\n+<p>Operations Technician Simulation lab - deployed by Ansible.</p>\nchanged: [ops-lnx01]\n\nTASK [Test the nginx configuration] ***\nskipping: [ops-lnx01]\n\nRUNNING HANDLER [Reload nginx] ***\nchanged: [ops-lnx01]\n\nPLAY RECAP ***\nops-lnx01 : ok=6  changed=3  unreachable=0  failed=0  skipped=1",
        note: "Nothing was changed yet. The diff shows the exact lines that would be added.",
        quiz: { q: "Why was the nginx -t task skipped?", options: [
          { t: "The config was broken", ok: false, why: "Then it would say failed, not skipping." },
          { t: "Command tasks do not run in check mode", ok: true, why: "Right. Ansible cannot know what an arbitrary command does without running it, so it skips it in --check." } ] } },
      { title: "Run it for real, then run it again", cmd: "ansible-playbook playbooks/nginx.yml --limit ops-lnx01",
        out: "TASK [Test the nginx configuration] ***\nok: [ops-lnx01]\n\nTASK [Make sure nginx is running and starts at boot] ***\nok: [ops-lnx01]\n\nPLAY RECAP ***\nops-lnx01 : ok=6  changed=0  unreachable=0  failed=0  skipped=0",
        note: "This is the repeat run. changed=0 and no handler: the server already matched the playbook, so nginx was not reloaded. That is idempotency." }
    ],
    cause: "Planned change, no fault.",
    lesson: "The playbook tests the config with nginx -t before the reload handler, so a broken template stops the play instead of taking nginx down."
  },
  {
    id: "MON-01", node: "mac", area: "Monitoring", level: "Intermediate", status: "Solved",
    date: "2026-11-23",
    title: "Counting failed SSH logins",
    ticket: "Security asks: who tried to log in to ops-lnx01 with users that do not exist?",
    skills: ["auth.log", "grep", "awk", "uniq -c", "Splunk SPL"],
    runbook: "monitoring/saved-searches.md",
    steps: [
      { title: "Search the log (Splunk: index=linux \"Invalid user\")", cmd: "sudo grep \"Invalid user\" /var/log/auth.log | tail -5",
        out: "2026-11-23T07:40:36.223581+00:00 ops-lnx01 sshd[10975]: Invalid user admin from ::1 port 34404\n2026-11-23T07:40:36.420699+00:00 ops-lnx01 sshd[10978]: Invalid user test from ::1 port 34412\n2026-11-23T07:40:36.583959+00:00 ops-lnx01 sshd[10981]: Invalid user oracle from ::1 port 34424\n2026-11-23T07:40:36.713762+00:00 ops-lnx01 sshd[10984]: Invalid user admin from ::1 port 34434\n2026-11-23T07:40:55.206092+00:00 ops-lnx01 sudo:   ubuntu : TTY=pts/0 ; ... COMMAND=/usr/bin/grep 'Invalid user' /var/log/auth.log" },
      { title: "Count per user (Splunk: | stats count by user)", cmd: "sudo grep \"Invalid user\" /var/log/auth.log | awk '{print $(NF-4)}' | sort | uniq -c | sort -rn",
        out: "      3 ;\n      2 admin\n      1 test\n      1 oracle",
        quiz: { q: "Where do the three ; rows come from?", options: [
          { t: "An attacker used ; as a username", ok: false, why: "The four sshd lines show admin, test, oracle and admin." },
          { t: "My own grep commands, logged by sudo", ok: true, why: "Right. sudo writes every command to auth.log, and my command contains the search text, so every search adds a matching line." } ] } }
    ],
    cause: "The search was free text, so it also matched sudo's log of my own searches.",
    fix: { cmd: "sudo grep \"sshd.*Invalid user\" /var/log/auth.log | awk '{print $(NF-4)}' | sort | uniq -c | sort -rn", note: "Only sshd lines. Output not saved." },
    learned: "Always narrow a search by source and process. In Splunk that means index, sourcetype and a field such as process=sshd, not free text. The attempts came from ::1 (IPv6), which my IPv4-only Splunk rex would have missed, so I fixed it."
  },
  {
    id: "K8S-01", node: "mac", area: "Kubernetes", level: "Intermediate", status: "Solved",
    date: "2026-11-23",
    title: "A rollout that never finishes",
    ticket: "The deployment of the new web version never finishes.",
    skills: ["k3s", "kubectl describe", "Events", "rollout undo"],
    runbook: "kubernetes/scenarios/01-pod-not-starting/runbook.md",
    broke: { cmd: "kubectl apply -f broken-image-tag.yaml",
      note: "The break script rolls out a new version of the web deployment that points at an image tag that does not exist (nginx:1.27.99-lab), like a typo in a release." },
    steps: [
      { title: "Look at the pods", cmd: "sudo kubectl get pods -n ops-lab",
        out: "NAME                   READY   STATUS              RESTARTS   AGE\nweb-544c99b496-b8l97   0/1     ContainerCreating   0          19s\nweb-544c99b496-w6dc4   0/1     ContainerCreating   0          19s\nweb-6f6b8d684b-fdxbj   0/1     ErrImagePull        0          5s",
        note: "The middle of a pod name is its version (ReplicaSet): 544c99b496 is the old image, 6f6b8d684b the new one." },
      { title: "Read the Events", cmd: "sudo kubectl describe pod -n ops-lab web-6f6b8d684b-fdxbj | tail -8",
        out: "Normal   Scheduled  10s  default-scheduler  Successfully assigned ops-lab/web-6f6b8d684b-fdxbj to ops-lnx01\nNormal   Pulling    9s   kubelet  Pulling image \"nginx:1.27.99-lab\"\nWarning  Failed     9s   kubelet  Failed to pull image \"nginx:1.27.99-lab\": ... docker.io/library/nginx:1.27.99-lab: not found\nWarning  Failed     9s   kubelet  Error: ErrImagePull\nNormal   BackOff    8s   kubelet  Back-off pulling image \"nginx:1.27.99-lab\"\nWarning  Failed     8s   kubelet  Error: ImagePullBackOff",
        quiz: { q: "ImagePullBackOff or CrashLoopBackOff: which fits a wrong image tag?", options: [
          { t: "ImagePullBackOff", ok: true, why: "Right. The image cannot be downloaded, so the container never starts." },
          { t: "CrashLoopBackOff", ok: false, why: "That is a container that starts and then exits again and again, for example after a bad config." } ] } }
    ],
    cause: "The new image tag nginx:1.27.99-lab does not exist in the registry.",
    fix: { cmd: "sudo kubectl rollout undo deployment/web -n ops-lab", out: "Warning: resource deployments/web was previously managed with 'kubectl apply'. ...\ndeployment.apps/web rolled back",
      note: "rollout undo is the quick fix. Afterwards the correct version belongs in the manifest in Git, or the next kubectl apply brings the change back." },
    verify: { cmd: "sudo kubectl get pods -n ops-lab && curl -I http://localhost:30080", out: "web-544c99b496-b8l97   1/1     Running   0          102s\nweb-544c99b496-w6dc4   1/1     Running   0          102s\nHTTP/1.1 200 OK\nServer: nginx/1.27.5" }
  },
  {
    id: "NET-01", node: "ws01", area: "Windows", level: "Intermediate", status: "Diagnosed",
    date: "2026-11-21",
    title: "The client cannot find the domain",
    ticket: "A Windows client cannot find dc01.lab.local.",
    skills: ["ipconfig /all", "nslookup", "ping", "DNS", "Active Directory"],
    runbook: "docs/lab-journal.md",
    steps: [
      { title: "Does the name resolve?", cmd: "nslookup dc01.lab.local",
        note: "From my notes, not a saved copy: Server: UnKnown, Address 192.168.182.2, then Non-existent domain. The answer came from 192.168.182.2, the VMware NAT gateway, not from a domain controller." },
      { title: "Ask the DC directly", cmd: "ping 192.168.182.10\nnslookup dc01.lab.local 192.168.182.10",
        note: "From my notes: ping got no reply, nslookup said DNS request timed out. Nothing answers at the DC's address." },
      { title: "Look at the server itself", cmd: "ipconfig /all",
        out: "Host Name . . . . : WIN-2ME75DLT49A\nPrimary Dns Suffix  :\nDHCP Enabled. . . . : Yes\nIPv4 Address. . . . : 192.168.182.147(Preferred)\nSubnet Mask . . . . : 255.255.255.0\nDefault Gateway . . : 192.168.182.2\nDHCP Server . . . . : 192.168.182.254\nDNS Servers . . . . : 192.168.182.2",
        note: "Copied from a photo of the screen, shortened.",
        quiz: { q: "Which line shows that this server is not a domain controller?", options: [
          { t: "Primary Dns Suffix is empty", ok: true, why: "Right. A DC for lab.local shows lab.local here. The random host name and DHCP point the same way." },
          { t: "Subnet Mask 255.255.255.0", ok: false, why: "A /24 mask is normal for the lab network." },
          { t: "Default Gateway 192.168.182.2", ok: false, why: "That is the correct VMware NAT gateway." } ] } }
    ],
    cause: "The server was never renamed or promoted to a domain controller. It got its address from VMware's DHCP, so lab.local did not exist and the client asked VMware's DNS.",
    fix: { note: "Planned: static IP 192.168.182.10, rename to DC01, install AD DS and create lab.local, then point the client's DNS at DC01. Steps are in docs/windows-lab-setup.md." },
    lesson: "When a client cannot find the domain, check which DNS server it uses before anything else."
  },
  {
    id: "NET-00", node: "home", area: "Network", level: "Basic", status: "Practice",
    date: "2026-11-21",
    title: "Reading ping, nslookup and traceroute",
    ticket: "Practice: read the output of the standard network commands from my Mac.",
    skills: ["ping", "nslookup", "traceroute", "TTL", "NXDOMAIN"],
    runbook: "networking/practice-log.md",
    steps: [
      { title: "Reachability", cmd: "ping -c 4 8.8.8.8",
        out: "64 bytes from 8.8.8.8: icmp_seq=0 ttl=117 time=24.252 ms\n64 bytes from 8.8.8.8: icmp_seq=1 ttl=117 time=19.907 ms\n4 packets transmitted, 4 packets received, 0.0% packet loss\nround-trip min/avg/max/stddev = 16.636/20.195/24.252/2.704 ms",
        note: "0% loss, about 20 ms, low jitter (stddev 2.7 ms)." },
      { title: "Name resolution", cmd: "nslookup dc01.lab.local",
        out: "Server:\t\t2001:4600:4:fff::253\nAddress:\t2001:4600:4:fff::253#53\n\n** server can't find dc01.lab.local: NXDOMAIN",
        quiz: { q: "What does NXDOMAIN mean here?", options: [
          { t: "The DNS server did not answer", ok: false, why: "That would be a timeout." },
          { t: "The DNS server answered: this name does not exist", ok: true, why: "Right. The Mac asks the ISP's DNS, which has never heard of lab.local. DNS answers depend on which server you ask." } ] } },
      { title: "The path", cmd: "traceroute 8.8.8.8",
        out: " 1  192.168.68.1 (192.168.68.1)  12.236 ms  5.257 ms  5.349 ms\n 2  xxxxxxxx-gw.ti.telenor.net (88.91.x.x)  7.361 ms  5.681 ms  5.566 ms\n 3  * * *\n 4  ti3219b320-ae3-0.ti.telenor.net (146.172.105.122)  21.920 ms  12.428 ms  13.592 ms",
        note: "* * * followed by working hops is normal: that router forwards traffic but does not answer traceroute probes." }
    ],
    cause: "Practice, no fault."
  }
];

/* Scenarios that exist in the lab but that I have not run yet. Only the ticket is shown. */
const QUEUED = [
  { id: "LNX-04", area: "Linux", level: "Basic", title: "403 Forbidden", ticket: "The website on ops-lnx01 shows 403 Forbidden." },
  { id: "LNX-05", area: "Linux", level: "Basic", title: "Backup job produces nothing", ticket: "The backup job on ops-lnx01 is not producing any files." },
  { id: "LNX-06", area: "Linux", level: "Intermediate", title: "SSH login refused", ticket: "User labuser cannot log in to ops-lnx01 with SSH any more." },
  { id: "LNX-07", area: "Linux", level: "Intermediate", title: "Server is very slow", ticket: "ops-lnx01 is very slow." },
  { id: "LNX-08", area: "Network", level: "Intermediate", title: "Nothing resolves by name", ticket: "ops-lnx01 cannot reach anything by name (apt update fails too)." },
  { id: "WIN-01", area: "Windows", level: "Basic", title: "Printers disappeared", ticket: "A user on WS01 cannot print, and the printers have disappeared." },
  { id: "WIN-02", area: "Windows", level: "Basic", title: "C: drive almost full", ticket: "Users report that WS01 is slow and says the disk is almost full." },
  { id: "WIN-03", area: "Windows", level: "Intermediate", title: "Intranet page not found", ticket: "Users cannot open http://intranet.lab.local - the page cannot be found." },
  { id: "WIN-04", area: "Windows", level: "Intermediate", title: "Group Policy change", ticket: "Change: add a logon notice to WS01 with a GPO, test it and roll it back." },
  { id: "K8S-02", area: "Kubernetes", level: "Intermediate", title: "Pod in CrashLoopBackOff", ticket: "The new web pods start and stop over and over." }
];
