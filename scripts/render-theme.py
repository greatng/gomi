"""Render the game's original score through Chromium Web Audio, then master with ffmpeg."""
import base64
import subprocess
from shutil import which
from playwright.sync_api import sync_playwright

bundle = subprocess.check_output(['node_modules/.bin/esbuild','src/audio/theme.ts','--bundle','--global-name=GomiMusic']).decode()
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
    page = browser.new_page()
    page.add_script_tag(content=bundle)
    length=page.evaluate("""async () => {
      const {themeBpm,themeSteps,createTheme}=GomiMusic
      const ctx=new OfflineAudioContext(2,Math.ceil((themeSteps*30/themeBpm+2.4)*44100),44100)
      const theme=createTheme(ctx,ctx.destination)
      let t=.02
      for(let i=0;i<themeSteps;i++) t+=theme.play(i,t,'normal')
      theme.ending(t,true)
      const buffer=await ctx.startRendering()
      const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
      const stereo=new Float32Array(left.length*2)
      for(let i=0;i<left.length;i++){stereo[i*2]=left[i];stereo[i*2+1]=right[i]}
      window.bytes=new Uint8Array(stereo.buffer)
      return bytes.length
    }""")
    with subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar','44100','-ac','2','-i','pipe:0',
      '-af','loudnorm=I=-15:TP=-1.5:LRA=8','-ar','44100','-b:a','192k','-metadata','title=Gomi! One More Time!',
      '-metadata','album=Gomi ゴミ','dist/Gomi-One-More-Time.mp3'],stdin=subprocess.PIPE) as proc:
        for i in range(0,length,262144):
            data=page.evaluate("""i=>{let s='';for(let j=i;j<Math.min(i+262144,bytes.length);j+=8192)
              s+=String.fromCharCode(...bytes.subarray(j,j+8192));return btoa(s)}""",i)
            proc.stdin.write(base64.b64decode(data))
        proc.stdin.close()
        assert proc.wait()==0
    browser.close()
