// Render the original vector at native asset sizes. Run from frontend-only.
const fs=require('node:fs');
const {Resvg}=require('@resvg/resvg-js');
const paths=require('../src/academy/mark.json');
const path=paths.map(([fill,d])=>'<path fill="'+fill+'" d="'+d+'"/>').join('');
function svg(size,background,radius=0){
 const pad=(size-40)/2;
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'">'+(background?'<rect width="100%" height="100%" rx="'+radius+'" fill="#603FDC"/>':'')+'<g transform="translate('+pad+' '+pad+')">'+path+'</g></svg>';
}
const png=(file,input,width)=>fs.writeFileSync(file,new Resvg(input,{fitTo:{mode:'width',value:width}}).render().asPng());
const dir='assets/images/';
fs.writeFileSync(dir+'lingora.svg',svg(40,true,10)+'\n');
png(dir+'lingora-icon.png',svg(40,true),1024);
png(dir+'lingora-adaptive.png',svg(64,false),1024);
png(dir+'lingora-logo.png',svg(40,true,10),512);
const res='android/app/src/main/res/';
for(const [bucket,width] of Object.entries({mdpi:96,hdpi:144,xhdpi:192,xxhdpi:288,xxxhdpi:384,nodpi:192})){
 png(res+'drawable-'+bucket+'/splashscreen_logo.png',svg(40,true,10),width);
}
for(const [file,background,size] of [['lingora_launcher',true,40],['lingora_foreground',false,64]]){
 const inset=(size-40)/2;
 fs.writeFileSync(res+'drawable/'+file+'.xml','<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="'+size+'" android:viewportHeight="'+size+'">\n'+(background?'<path android:fillColor="#603FDC" android:pathData="M0 0H40V40H0Z"/>\n':'')+'<group android:translateX="'+inset+'" android:translateY="'+inset+'">\n'+paths.map(([color,d])=>'<path android:fillColor="'+color+'" android:pathData="'+d+'"/>').join('\n')+'\n</group>\n</vector>\n');
}
