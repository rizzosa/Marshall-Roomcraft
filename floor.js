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

function paintFloor(ctx, entries, pixelsPerInch){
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

function exportPlansPng(plans){
 const margin=48, heading=60, emptyHeight=28;
 const sections=plans.map(({title,entries})=>({
  title,entries,bounds:entries.length?floorBounds(entries):null
 }));
 const widest=Math.max(1,...sections.map(section=>section.bounds?.w??0));
 const totalDepth=sections.reduce((sum,section)=>sum+(section.bounds?.h??0),0);
 const ratio=Math.min(8,2240/widest,(sections.length===1?2240:4000)/Math.max(1,totalDepth));
 const height=bounds=>bounds?Math.ceil(bounds.h*ratio):emptyHeight;
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(320,Math.ceil(widest*ratio)+margin*2);
 canvas.height=margin+sections.reduce((sum,section)=>sum+heading+height(section.bounds)+margin,0);
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#edf0e8';ctx.fillRect(0,0,canvas.width,canvas.height);
 let top=margin;
 for(const {title,entries,bounds} of sections){
  ctx.fillStyle='#17362b';ctx.font='600 42px Georgia';ctx.textBaseline='top';
  ctx.fillText(title,margin,top,canvas.width-margin*2);
  if(bounds){
   const {x,y,w}=bounds;
   ctx.save();
   ctx.translate((canvas.width-w*ratio)/2-x*ratio,top+heading-y*ratio);
   ctx.scale(ratio,ratio);
   paintFloor(ctx,entries,ratio/2);
   ctx.restore();
  }else{
   ctx.font='16px system-ui';
   ctx.fillText('No rooms on this floor',margin,top+heading);
  }
  top+=heading+height(bounds)+margin;
 }
 return canvas;
}
