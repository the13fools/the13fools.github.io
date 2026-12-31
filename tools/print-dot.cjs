// node tools/print-dot.cjs frames DIR 3 9.15 21 55 71 84 95 107
// node tools/print-dot.cjs movie DIR SCORE.wav
'use strict';
const {createCanvas}=require('@napi-rs/canvas');
const {studio,duration}=require('../play/spheres/course/dot-art.js');
const fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const [mode,out,...args]=process.argv.slice(2);
const width=mode==='frames'?800:1600;
const stage=createCanvas(width,width*9/16),ctx=stage.getContext('2d');
ctx.scale(width/1600,width/1600);
const render=studio(ctx,createCanvas);
if(mode==='frames'){
  for(const t of args){
    render(Number(t));
    fs.writeFileSync(path.join(out,t+'.jpg'),stage.toBuffer('image/jpeg',95));
  }
}else if(mode==='movie'&&args[0]){
  (async()=>{
    const file=path.join(out,'Dot-vs-The-End.mp4');
    const enc=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1600x900','-r','24','-i','-',
      '-i',args[0],'-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-preset','veryfast','-threads','6',
      '-c:a','aac','-b:a','192k','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit']});
    const done=once(enc,'close');
    for(let i=0;i<24*duration;i++){
      render(i/24);
      if(!enc.stdin.write(Buffer.from(stage.data())))await once(enc.stdin,'drain');
      if(i%240===0)console.log('Frame',i);
    }
    enc.stdin.end();
    if((await done)[0])throw Error('Encoding failed');
  })().catch(e=>{console.error(e);process.exitCode=1});
}else throw Error('Expected movie DIR SCORE.wav or frames DIR TIME ...');
