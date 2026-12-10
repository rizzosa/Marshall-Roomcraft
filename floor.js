'use strict';

function arrangeFloor(rooms, getDimensions, knownRooms){
 const gap=16, rowWidth=450;
 const entries=rooms.map(room=>{
  const dimensions=getDimensions(room);
  const turn=room.turn??0;
  const [w,h]=floorSize(dimensions??[96,72],turn);
  const [x,y]=room.position??[0,0];
  return {room,w,h,x,y,turn,measured:!!dimensions,estimated:!knownRooms.has(room.id)};
 });
 let x=0, y=0, rowHeight=0;
 for(const entry of entries){
  if(entry.room.position)y=Math.max(y,entry.y+entry.h+gap);
 }
 for(const entry of entries){
  if(entry.room.position)continue;
  if(x>0&&x+entry.w>rowWidth){
   x=0;y+=rowHeight+gap;rowHeight=0;
  }
  entry.x=x;entry.y=y;
  x+=entry.w+gap;rowHeight=Math.max(rowHeight,entry.h);
 }
 return entries;
}

function floorSize([w,h],turn){
 return turn%2?[h,w]:[w,h];
}

function floorPiece({x,y,w,h},entry){
 switch(entry.turn){
  case 1:return [entry.w-y-h,x,h,w];
  case 2:return [entry.w-x-w,entry.h-y-h,w,h];
  case 3:return [y,entry.h-x-w,h,w];
  default:return [x,y,w,h];
 }
}

function resizeFloorRoom(entry,edge,delta){
 const axis=edge==='left'||edge==='right'?'x':'y';
 const size=axis==='x'?'w':'h';
 const leading=edge==='left'||edge==='top';
 const change=leading?-delta:delta;
 const start=entry[axis], length=entry[size];
 const min=Math.max(12,leading?start+length-12000:12);
 const max=Math.min(1200,leading?start+length+12000:1200);
 const next=Math.round(Math.max(min,Math.min(max,length+change))*100)/100;
 return {...entry,[axis]:leading?start+length-next:start,[size]:next};
}

function snapFloorRoom(entry,rooms,edge,tolerance){
 const next={...entry}, guides=[];
 for(const [axis,size,leading,trailing] of [['x','w','left','right'],['y','h','top','bottom']]){
  if(edge&&edge!==leading&&edge!==trailing)continue;
  const movingEdges=edge?[edge===leading?entry[axis]:entry[axis]+entry[size]]
   :[entry[axis],entry[axis]+entry[size]];
  let closest=null;
  for(const other of rooms){
   if(other.room.id===entry.room.id)continue;
   for(const target of [other[axis],other[axis]+other[size]]){
    for(const moving of movingEdges){
     const distance=target-moving;
     if(Math.abs(distance)>tolerance||(closest&&Math.abs(distance)>=Math.abs(closest.distance)))continue;
     if(edge){
      const candidate=resizeFloorRoom(entry,edge,distance);
      const coordinate=candidate[axis]+(edge===trailing?candidate[size]:0);
      if(Math.abs(coordinate-target)>.0051)continue;
     }
     closest={distance,target};
    }
   }
  }
  if(!closest)continue;
  if(edge)Object.assign(next,resizeFloorRoom(entry,edge,closest.distance));
  else next[axis]+=closest.distance;
  guides.push({axis,coordinate:closest.target});
 }
 return {next,guides};
}

function floorBounds(entries){
 let left=Infinity, top=Infinity, right=-Infinity, bottom=-Infinity;
 for(const {x,y,w,h} of entries){
  left=Math.min(left,x);top=Math.min(top,y);
  right=Math.max(right,x+w);bottom=Math.max(bottom,y+h);
 }
 return {x:left,y:top,w:right-left,h:bottom-top};
}

const pieceColors={
 sofa:['#cbdcc7','#79917b'],
 bed:['#ded0ec','#8c78a4'],
 table:['#e8d5b7','#a8885f'],
 rug:['#e7e1cb','#9d8a62'],
 opening:['#dbedfc','#3e718c'],
 other:['#ded0ec','#8c78a4']
};

function paintFloor(ctx, entries, pixelsPerInch, showPieceNames=true){
 for(const entry of entries){
  const {room,x,y,w,h,measured,estimated}=entry;
  const dotted=estimated||!measured;
  ctx.save();
  ctx.translate(x,y);
  ctx.fillStyle=dotted?'rgba(39, 68, 55, 0.06)':'#fcfcf5';
  ctx.fillRect(0,0,w,h);
  if(measured){
   ctx.save();
   ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
   ctx.beginPath();
   for(let i=12;i<w;i+=12){ctx.moveTo(i,0);ctx.lineTo(i,h);}
   for(let i=12;i<h;i+=12){ctx.moveTo(0,i);ctx.lineTo(w,i);}
   ctx.strokeStyle='#dfe6d9';ctx.lineWidth=.35/pixelsPerInch;ctx.stroke();
   const pieces=[...room.pieces].sort((a,b)=>Number(b.type==='rug')-Number(a.type==='rug'));
   for(const p of pieces){
    const [fill,stroke]=pieceColors[p.type];
    ctx.fillStyle=fill;ctx.strokeStyle=stroke;ctx.lineWidth=.65/pixelsPerInch;
    const [px,py,pw,ph]=floorPiece(p,entry);
    ctx.fillRect(px,py,pw,ph);ctx.strokeRect(px,py,pw,ph);
    if(!showPieceNames)continue;
    const font=Math.min(ph*.55,9/pixelsPerInch,pw/3);
    if(font*pixelsPerInch<6)continue;
    ctx.font=font+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#23382e';ctx.fillText(p.name,px+pw/2,py+ph/2,pw*.9);
   }
   ctx.restore();
  }
  ctx.strokeStyle='#274437';ctx.lineWidth=1.5/pixelsPerInch;
  if(dotted){
   ctx.lineCap='round';
   ctx.setLineDash([0,4/pixelsPerInch]);
  }
  ctx.strokeRect(0,0,w,h);
  const font=Math.min(12/pixelsPerInch,w/5,h/5);
  const inset=4/pixelsPerInch, labelWidth=w-inset*2;
  if(labelWidth>0&&font*pixelsPerInch>=5){
   ctx.font='600 '+font+'px system-ui';ctx.textAlign='left';ctx.textBaseline='top';
   if(!dotted){
    ctx.fillStyle='#fcfcf5';
    ctx.fillRect(inset,inset,Math.min(labelWidth,ctx.measureText(room.name).width+inset),font*1.3);
   }
   ctx.fillStyle='#23382e';ctx.fillText(room.name,inset*1.5,inset,labelWidth-inset/2);
   if(!measured){
    ctx.font=font*.85+'px system-ui';
    ctx.fillText('Needs dimensions',inset*1.5,inset+font*1.55,labelWidth-inset/2);
   }
  }
  ctx.restore();
 }
}

function wrapFurnitureLabel(ctx,name,width){
 const lines=[];
 let line='';
 for(const word of name.trim().split(/\s+/)){
  if(ctx.measureText(word).width>width)return [];
  const candidate=line?line+' '+word:word;
  if(ctx.measureText(candidate).width<=width){
   line=candidate;
  }else{
   lines.push(line);line=word;
  }
 }
 lines.push(line);
 return lines;
}

function exportFurnitureBoxes(entries){
 const boxes=[];
 for(const entry of entries){
  if(!entry.measured)continue;
  for(const piece of entry.room.pieces){
   const [x,y,w,h]=floorPiece(piece,entry);
   const left=Math.max(0,x),top=Math.max(0,y);
   const width=Math.min(entry.w,x+w)-left,height=Math.min(entry.h,y+h)-top;
   if(width>0&&height>0)boxes.push({
    name:piece.name,x:entry.x+left+width/2,y:entry.y+top+height/2,w:width,h:height
   });
  }
 }
 return boxes;
}

function paintFurnitureLabels(ctx,boxes,originX,originY,ratio,firstNumber=1){
 const font=27, lineHeight=33, key=[];
 for(const box of boxes){
  const x=originX+box.x*ratio,y=originY+box.y*ratio;
  ctx.font='700 '+font+'px system-ui';
  ctx.textAlign='center';ctx.textBaseline='middle';
  const lines=wrapFurnitureLabel(ctx,box.name,box.w*ratio-14);
  if(lines.length&&lines.length<=3&&lines.length*lineHeight<=box.h*ratio-8){
   ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.lineJoin='round';
   ctx.fillStyle='#17362b';
   lines.forEach((line,index)=>{
    const baseline=y+(index-(lines.length-1)/2)*lineHeight;
    ctx.strokeText(line,x,baseline);ctx.fillText(line,x,baseline);
   });
  }else{
   const number=String(firstNumber+key.length);
   key.push(box.name);
   const badgeWidth=Math.max(32,20+number.length*14);
   ctx.fillStyle='#17362b';ctx.fillRect(x-badgeWidth/2,y-17,badgeWidth,34);
   ctx.strokeStyle='#fff';ctx.lineWidth=2;
   ctx.strokeRect(x-badgeWidth/2,y-17,badgeWidth,34);
   ctx.fillStyle='#fff';ctx.font='700 22px system-ui';ctx.fillText(number,x,y);
  }
 }
 return key;
}

function paintFurnitureKey(ctx,key,left,top,width,height,columns){
 const rows=Math.ceil(key.length/columns),rowHeight=Math.min(36,(height-24)/rows);
 const columnWidth=width/columns;
 ctx.fillStyle='#17362b';ctx.font='600 '+Math.min(25,rowHeight*.74)+'px system-ui';
 ctx.textAlign='left';ctx.textBaseline='top';
 key.forEach((name,item)=>{
  const x=left+Math.floor(item/rows)*columnWidth;
  const y=top+12+(item%rows)*rowHeight;
  ctx.fillText((item+1)+'. '+name,x,y,columnWidth-22);
 });
}

function exportPlansPng(plans){
 const combined=plans.length>1, canvasSize=combined?3000:2400;
 const margin=56,gap=64,heading=86;
 const tile=combined?(canvasSize-margin*2-gap)/2:canvasSize-margin*2;
 const columns=3, combinedKey=[];
 const canvas=document.createElement('canvas');
 canvas.width=canvasSize;canvas.height=canvasSize;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#edf0e8';ctx.fillRect(0,0,canvasSize,canvasSize);
 const sections=plans.map(({title,entries})=>{
  const boxes=exportFurnitureBoxes(entries);
  const keyRows=Math.ceil(boxes.length/columns);
  const keyHeight=!combined&&keyRows?Math.min(tile*.36,24+keyRows*36):0;
  return {title,entries,boxes,keyHeight,bounds:entries.length?floorBounds(entries):null};
 });
 const ratio=Math.min(14,...sections.filter(section=>section.bounds).map(({bounds,keyHeight})=>
  Math.min((tile-48)/bounds.w,(tile-heading-keyHeight-48)/bounds.h)));
 sections.forEach(({title,entries,boxes,bounds,keyHeight},index)=>{
  const left=margin+index%2*(tile+gap);
  const top=margin+Math.floor(index/2)*(tile+gap);
  ctx.fillStyle='#17362b';ctx.font='600 46px Georgia';
  ctx.textAlign='left';ctx.textBaseline='top';
  ctx.fillText(title,left,top,tile);
  if(!bounds){
   ctx.font='24px system-ui';ctx.fillText('No rooms on this floor',left,top+heading);
   return;
  }
  const {x,y,w,h}=bounds;
  const originX=left+(tile-w*ratio)/2-x*ratio;
  const originY=top+heading+(tile-heading-keyHeight-h*ratio)/2-y*ratio;
  ctx.save();
  ctx.translate(originX,originY);ctx.scale(ratio,ratio);
  paintFloor(ctx,entries,ratio/2,false);
  ctx.restore();
  const key=paintFurnitureLabels(ctx,boxes,originX,originY,ratio,combinedKey.length+1);
  if(combined)combinedKey.push(...key);
  else if(key.length)paintFurnitureKey(ctx,key,left,top+tile-keyHeight,tile,keyHeight,columns);
 });
 if(combinedKey.length){
  const left=margin+tile+gap,top=margin+tile+gap;
  ctx.fillStyle='#17362b';ctx.font='600 46px Georgia';
  ctx.textAlign='left';ctx.textBaseline='top';
  ctx.fillText('Furniture key',left,top,tile);
  paintFurnitureKey(ctx,combinedKey,left,top+heading,tile,tile-heading,2);
 }
 return canvas;
}
