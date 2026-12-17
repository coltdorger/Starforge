export const campaigns:Record<string,{name:string;cost:number;effect:string}>={
  news:{name:'Victory newsreels',cost:22,effect:'Up to 40% more morale from victories'},
  recruit:{name:'Recruitment drive',cost:28,effect:'+12 manpower and +0.2 morale daily'},
  bonds:{name:'War bonds appeal',cost:30,effect:'Raise up to 70 credits daily at full morale'},
  know:{name:'Know your enemy',cost:24,effect:'Reduce territory and unit penalties by up to 35%'},
  unity:{name:'Unity broadcasts',cost:20,effect:'+0.7 unity and +0.2 morale daily'},
  rumor:{name:'Rumor control',cost:18,effect:'Up to 50% fewer and shorter strikes. Blunt hostile broadcasts'},
  allies:{name:'Allied outreach',cost:32,effect:'Up to +1.5 support per partner daily'}
};
export const funding=[['Off',0,0],['Low',12,.25],['Medium',30,.45],['High',65,.6]] as const;
