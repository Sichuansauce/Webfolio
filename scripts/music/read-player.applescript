if application "Music" is not running then return ""
tell application "Music"
 if player state is not playing then return ""
 try
  set songName to name of current track
  set songArtist to artist of current track
  return songName & (ASCII character 31) & songArtist
 on error
  return ""
 end try
end tell
