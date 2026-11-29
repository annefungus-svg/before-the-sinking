// src 留空即使用动态分镜。cue 的 at 为成片时间（秒），交付后按成片校时。
window.scenes = [
  {title:'下潜', look:'water', action:'开始下潜', lines:['同事：注意气量，今天主要调查船体中段。']},
  {title:'沉船中段', look:'water', action:'靠近海床', lines:['探照灯掠过断裂的船肋。']},
  {title:'泥沙下的青瓷', look:'water', prop:'bowl', task:'sand', lines:['泥沙下露出一道青绿色的边。']},
  {title:'少了一个', look:'memory', prop:'bowl', clip:'04', lines:['码头边，几个人围着刚端上桌的粉。','阿福低头一看，桌上少了一碗。']},
  {title:'木板下的铜钱', look:'water', prop:'coin', task:'board', lines:['木板下面传来一声轻响。']},
  {title:'为什么要出海？', look:'memory', prop:'coin', clip:'06', lines:['阿舟：掌柜的，就这些啊？　钱掌柜：剩下的回来再结。','阿舟：这跑一趟海，真能赚那么多钱？','钱掌柜：同样一件瓷器，运到海那边，价钱可就不一样了。','周船长：不出海吃什么？　阿福：粉啊。','周船长：老地方放着，别又弄丢了。钥匙落进瓦罐。']},
  {title:'记忆里的门', look:'water', prop:'door', action:'跟着记忆往前', lines:['视角短暂变成船上人的眼睛。一只手从瓦罐边移开。']},
  {title:'瓦罐与货舱', look:'water', prop:'jar', task:'key', lines:['门边的瓦罐还在。']},
  {title:'出水', look:'water', prop:'bowl', clip:'09', action:'上浮至水面', lines:['货舱里，一摞摞青瓷碗从黑暗中显现。']},
  {title:'隔着玻璃', look:'museum', prop:'bowl', clip:'10', lines:['探照灯下的碗沿，在展柜灯光里重新亮起。','讲解员：瓷器是古代海上贸易的货物，也是船上生活留下的线索。']},
  {title:'最后一趟航程', look:'memory', prop:'bowl', clip:'11', lines:['海上风雨渐紧。阿舟说，回去想把家里的房子修好。','阿福说，回去想开一家粉铺。','回到展柜前，耳边只剩下脚步声。','……好久没吃粉了。']}
].map((scene,index) => ({
  id:String(index+1).padStart(2,'0'), src:'', status:'placeholder',
  cues:scene.lines.map((text,index)=>({at:index*4,text})),
  ...scene
}));
