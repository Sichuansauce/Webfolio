#!/usr/bin/env python3
"""Install the user-authorized Music observer (once a minute).
Reads JSON credentials with hidden input; stores them only in macOS Keychain.
"""
import getpass, json, os, plistlib, shlex, subprocess, sys
from pathlib import Path
config=json.loads(getpass.getpass('Music sync configuration (hidden): '))
assert config['site']=='https://zicheng-webfolio-2026.brainyarmadillo.chatgpt.site'
secret=json.dumps(config,separators=(',',':'))
command='add-generic-password -U -s chatgpt.webfolio.music-sync -a webfolio-device -w '+shlex.quote(secret)+'\nquit\n'
r=subprocess.run(['/usr/bin/security','-i'],input=command,text=True,capture_output=True)
if r.returncode: raise RuntimeError('Could not store sync configuration in Keychain')
folder=Path.home()/'Library/LaunchAgents';folder.mkdir(parents=True,exist_ok=True)
plist=folder/'chatgpt.webfolio.music-sync.plist'
logdir=Path(__file__).resolve().parents[2]/'.local';logdir.mkdir(exist_ok=True)
job={'Label':'chatgpt.webfolio.music-sync','ProgramArguments':[sys.executable,str(Path(__file__).with_name('sync.py').resolve())],'StartInterval':60,'RunAtLoad':True,'ProcessType':'Background','StandardOutPath':str(logdir/'music-sync.log'),'StandardErrorPath':str(logdir/'music-sync-error.log')}
plist.write_bytes(plistlib.dumps(job));plist.chmod(0o600)
subprocess.run(['/bin/launchctl','bootout',f'gui/{os.getuid()}',str(plist)],capture_output=True)
subprocess.run(['/bin/launchctl','bootstrap',f'gui/{os.getuid()}',str(plist)],check=True)
print('Music observer installed: every 60 seconds, credentials stored in Keychain.')
