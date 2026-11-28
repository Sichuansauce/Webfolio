#!/usr/bin/env python3
"""Read only this Mac's actively playing Music track; upload an observed play time.
Credentials live in macOS Keychain, never in the checkout or browser bundle.
"""
import json, subprocess, sys, time, unicodedata
from pathlib import Path
from urllib.parse import urlencode, urlparse
from urllib.request import Request, build_opener, HTTPRedirectHandler
SERVICE='chatgpt.webfolio.music-sync'
ACCOUNT='webfolio-device'
class NoRedirect(HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs): return None

def normalized(s):
 return ''.join(c for c in unicodedata.normalize('NFKD',s).casefold() if c.isalnum())
def song_link(title,artist):
 params=urlencode({'term':title+' '+artist,'media':'music','entity':'song','limit':10,'country':'cn'})
 fallback='https://music.apple.com/cn/search?'+urlencode({'term':title+' '+artist})
 try:
  with build_opener().open('https://itunes.apple.com/search?'+params,timeout=15) as r: results=json.load(r).get('results',[])
  for song in results:
   if normalized(song.get('trackName',''))==normalized(title) and normalized(song.get('artistName',''))==normalized(artist):
    link=song.get('trackViewUrl','')
    if urlparse(link).hostname=='music.apple.com': return link
 except Exception: pass
 return fallback

def main():
 script=Path(__file__).with_name('read-player.applescript')
 r=subprocess.run(['/usr/bin/osascript',str(script)],capture_output=True,text=True,timeout=20)
 if r.returncode: raise RuntimeError('Music permission or playback metadata unavailable')
 value=r.stdout.strip()
 if not value:
  print('No active Music playback; previous listening record preserved.');return
 title,artist=value.split(chr(31),1)
 key=subprocess.run(['/usr/bin/security','find-generic-password','-s',SERVICE,'-a',ACCOUNT,'-w'],capture_output=True,text=True,check=True)
 config=json.loads(key.stdout)
 url=config['site'].rstrip('/')+'/api/music/ingest'
 payload={'title':title,'artist':artist,'url':song_link(title,artist),'lastPlayedAt':int(time.time()*1000),'source':'mac'}
 headers={'Content-Type':'application/json','Authorization':'Bearer '+config['ingestToken']}
 if config.get('siteToken'): headers['OAI-Sites-Authorization']='Bearer '+config['siteToken']
 req=Request(url,data=json.dumps(payload).encode(),headers=headers,method='POST')
 with build_opener(NoRedirect()).open(req,timeout=20) as r:
  if r.status!=200: raise RuntimeError('Music sync rejected')
 print('Music listening record synchronized.')
if __name__=='__main__':
 try:main()
 except Exception as e:
  print('Music sync failed: '+type(e).__name__,file=sys.stderr);sys.exit(1)
