'use strict';
(() => {
  const get = id => document.getElementById(id);
  const {tickets} = globalThis.FoldlineTickets;
  const {evaluate, nearest} = globalThis.Foldline;
  const {box,bleed} = globalThis.KiteProof;
  const {front,detail} = globalThis.FoldlineArt;
  const mm = n => (n/10).toFixed(1);
  const english = new Map();
  for (const el of document.querySelectorAll('[data-t]')) english.set(el.dataset.t,el.textContent);
  const chinese = {
    brand:'包装校样台', front:'折叠后的正面', copy:'货号字框', keep:'徽标保护区', edges:'边距',
    proof:'纸套校样', title:'货号离徽标够远吗？', intro:'同一份图稿，两种生产方式。切换工单，对比允许偏差下的最小间距。',
    ink:'徽标与文字共版印刷',seal:'折叠成型后另贴标签',position:'货号左边距',
    short:'把上方出血从 2.8 毫米改为 2.5 毫米', reset:'重置',
    trace:'核对计算过程和工单来源', foot:'这是虚构的版式练习。投入生产前仍需检查实物样张。',
    scope:'本页读取本地快照。运行 npm run replay 可以复核两张查询回执。回执只记录检索依据，几何判断另行计算。'
  };
  let job='FL17S', zh=false;
  const tr=(en,cn)=>zh?cn:en;
  const buttons=[get('ink'),get('seal')];
  function current() {
    const spec=tickets[job].spec;
    const art={job,box:[Number(get('x').value),...box.slice(1)],
      bleed:[get('short').checked?25:bleed[0],bleed[1]]};
    return {spec,art,check:evaluate(spec,art),plan:nearest(spec,art)};
  }
  function render() {
    const {spec,art,check,plan}=current();
    const ticket=tickets[job];
    const shared=spec.marks[0].mode==='shared';
    const gap=check.marks[0].separation, over=gap<0;
    for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.id===job));
    get('drawing').innerHTML=front({spec,art,check});
    get('closeup').innerHTML=detail(spec,art,check);
    document.documentElement.style.setProperty('--mark',check.copyOK?'#06836f':'#cf352e');
    document.body.dataset.pass=check.ok?'yes':'no';
    get('xval').textContent=mm(art.box[0])+' mm';
    get('x').setAttribute('aria-valuetext',get('xval').textContent);
    get('margin').textContent=tr(over?'Overlap ':'Minimum gap ',over?'重叠 ':'最小间距 ')+mm(Math.abs(gap))+' mm';
    get('decision').textContent=tr(check.ok?'Within spec':!check.backgroundOK?'Short bleed':'Too close',
      check.ok?'符合工单':!check.backgroundOK?'出血不足':'间距不足');
    const rule=shared
      ? tr('Both layers move together. The dashed line marks the 2.0 mm requirement.','两层同步移动，相对距离不变。虚线对应工单要求的 2.0 毫米。')
      : tr('Ink can shift 0.6 mm right while the sticker shifts 0.8 mm left. The dashed line marks 2.0 mm.','印刷可向右偏 0.6 毫米，标签可同时向左偏 0.8 毫米。虚线对应 2.0 毫米。');
    get('note').textContent=check.backgroundOK ? rule :
      tr('Top bleed is 0.1 mm short after print travel. Extend the background before adjusting the code.',
         '扣除印刷偏差后，上方出血还差 0.1 毫米。请先延伸背景，再检查字框。');
    get('move').disabled=plan.status!=='move';
    get('move').textContent=plan.status==='move'
      ? tr('Move left ','向左移动 ')+mm(-plan.delta[0])+' mm'
      : plan.status==='keep'?tr('No move needed','无须移动'):tr('Fix the background first','先补足背景');
    const nominal=spec.marks[0].box[0]-art.box[0]-art.box[2];
    const equation=mm(nominal)+(shared?' − 0.0':' − 0.6 − 0.8')+' = '+mm(gap)+' mm';
    get('calculation').textContent=tr('Signed gap at the limiting alignment: ','极限偏差下的有符号间距为 ')+
      equation+tr('. Top extension after travel: ','。上方出血扣除偏差后为 ')+mm(art.bleed[0]-spec.print[1])+
      tr(' mm. Each needs at least 2.0 mm. Dragging the slider changes only the printed code.',
        ' 毫米。两项都须至少 2.0 毫米。滑块只移动货号字框。');
    const folder=shared?'ink':'seal';
    const sources=get('source');
    sources.replaceChildren();
    function link(label,url) {
      const a=document.createElement('a');
      a.href=url;
      a.textContent=label;
      sources.append(a);
    }
    link(job+' · '+ticket.locator,'knowledge/'+folder+'/SKILL.md');
    sources.append('  /  ');
    link(tr('Receipt','查询回执'),'pack/'+folder+'.receipt.json');
    sources.append('  /  ');
    link(tr('Citation','核验引用'),'pack/'+folder+'.cite.json');
    sources.append(document.createElement('br'),tr('Object ','证据对象 '),ticket.objectId);
    get('command').textContent='node scripts/job.mjs '+job+' '+[...art.box,...art.bleed].join(' ');
  }
  for (const button of buttons) button.addEventListener('click',()=>{job=button.dataset.id;render();});
  get('x').addEventListener('input',render);
  get('short').addEventListener('change',render);
  get('move').addEventListener('click',()=>{
    const {plan}=current();
    if (plan.status==='move') { get('x').value=String(plan.box[0]);render(); }
  });
  get('reset').addEventListener('click',()=>{
    get('x').value=String(box[0]);get('short').checked=false;job='FL17S';render();
  });
  get('lang').addEventListener('click',()=>{
    zh=!zh;
    document.documentElement.lang=zh?'zh':'en';
    get('lang').textContent=tr('中文','English');
    get('lang').lang=zh?'en':'zh';
    for (const el of document.querySelectorAll('[data-t]')) {
      el.textContent=zh?chinese[el.dataset.t]:english.get(el.dataset.t);
    }
    render();
  });
  render();
})();
