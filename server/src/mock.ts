export type TimelineType = 'fact' | 'inference' | 'fiction';

export interface WorldArchive {
  world_id: string;
  hypothesis: string;
  generated_at: string;
  world_name: string;
  divergence_point: string;
  overview: string;
  timeline: { year: string; event: string; impact: string; type: TimelineType }[];
  civilization: { technology: string; society: string; culture: string; economy: string };
  daily_life: string;
  news: { date: string; headline: string; content: string }[];
  future: string;
}

export function buildMockWorld(hypothesis: string): WorldArchive {
  const id = 'UNI-' + String(Math.floor(Math.random() * 9000) + 1000);
  return {
    world_id: id,
    hypothesis,
    generated_at: new Date().toISOString(),
    world_name: '恐龙纪元：鳞甲之地',
    divergence_point: '6600 万年前，希克苏鲁伯小行星擦过地球，未造成大灭绝；恐龙继续主宰陆地生态。',
    overview:
      '在这个平行世界里，白垩纪末期的那次撞击从未发生。恐龙并未退出舞台，而是在随后的数千万年里持续分化：体型较小的兽脚类向高智能、群居的方向演化，哺乳动物则长期停留在夜行的小型生态位。' +
      '气候与大陆漂移依旧按既定节奏进行，但生物圈的结构截然不同——森林由蕨类与裸子植物主导，草原上迁徙着巨大的鸭嘴龙群。灵长类从未获得扩张的机会，人类因此并未出现；取而代之的是一支名为“镰爪族”的类人恐龙，在约 200 万年前发展出工具、语言与定居农业。' +
      '本世界的文明年龄尚浅，却已迈入初级工业时代。',
    timeline: [
      { year: '约 6600 万年前', event: '小行星擦过地球，未引发全球性灭绝', impact: '恐龙生态圈得以延续，哺乳动物长期受压制于小型夜行生态位。', type: 'fiction' },
      { year: '约 3000 万年前', event: '兽脚类中出现脑容量显著增长的支系', impact: '群居狩猎与复杂声音交流成为主流，为后来的语言奠定基础。', type: 'inference' },
      { year: '约 200 万年前', event: '“镰爪族”开始使用石器与火', impact: '定居点出现，狩猎采集逐步让位于早期农业。', type: 'inference' },
      { year: '白垩纪晚期的生物背景', event: '现实中恐龙在此时已高度多样化，开花植物开始扩张', impact: '这一事实构成了本世界所有后续推演的起点。', type: 'fact' },
      { year: '公元 1 万年（镰爪历）', event: '首个跨大陆城邦联盟成立“鳞盟”', impact: '文字、度量衡与长途贸易网络形成，文明进入快速增长期。', type: 'fiction' },
    ],
    civilization: {
      technology: '以冶金与水力机械为核心。因体型与前肢结构限制，精密手工业依赖专用夹具与辅助工具；蒸汽动力刚刚起步。',
      society: '以氏群为基础的联盟制度，长老议会负责仲裁；个体地位取决于其所属群体的狩猎与耕作贡献。',
      culture: '崇拜“大坠星”传说——相信天空曾给予世界第二次机会。歌唱与低频鼓点是主要艺术形式。',
      economy: '以盐、金属和驯化植物的块茎为一般等价物；大型驮兽运输网络构成商业命脉。',
    },
    daily_life:
      '索拉是一名生活在河口城邦的织网匠。每天天未亮，她便被远处雷龙驮队的低频脚步声唤醒。她用尖利的前爪熟练地编结纤维，为渔夫们制作新的网具。' +
      '中午，她会到集市上换取干盐与根茎，顺便听老人们讲述“坠星”的传说。傍晚，全家聚在炉火边，用喉音歌唱一首古老的丰收调。',
    news: [
      { date: '镰爪历 10412 年 3 月 8 日', headline: '鳞盟议会批准首条跨大陆蒸汽运河', content: '经过三十年的争论，鳞盟长老议会今日以微弱多数批准运河计划，预计将缩短东西两岸的商路约四十日。' },
      { date: '镰爪历 10412 年 5 月 21 日', headline: '北方草原发现大型鸭嘴龙迁徙新路线', content: '学者团报告称，气候变化使迁徙路线向北偏移，沿线城邦已开始调整牧场与关税政策。' },
      { date: '镰爪历 10412 年 7 月 2 日', headline: '“夜行者”研究会公布小型哺乳动物驯化成果', content: '研究会宣布成功驯养一种夜行小兽用于谷仓防鼠，引发关于是否应为其设立保护区的讨论。' },
    ],
    future:
      '未来 100 年内，蒸汽动力与运河网络将推动大规模城市化，鳞盟可能演变为松散的联邦国家。' +
      '电学研究或将在后半个世纪起步，但前肢结构仍是精密制造的瓶颈。同时，对哺乳动物的认知转变可能带来新的生态与伦理议题。',
  };
}
