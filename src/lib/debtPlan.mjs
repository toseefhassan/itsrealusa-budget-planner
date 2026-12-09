export function simulateDebtPlan(debts, strategy, extraMinor) {
  const invalidDebt = debts.some((d) => {
    const balance = Number(d.current_balance_minor ?? 0);
    const minimum = Number(d.minimum_payment_minor ?? 0);
    const apr = Number(d.apr_basis_points ?? 0);
    return !Number.isSafeInteger(balance) || balance < 0 ||
      !Number.isSafeInteger(minimum) || minimum < 0 ||
      !Number.isSafeInteger(apr) || apr < 0;
  });
  if (invalidDebt || !Number.isSafeInteger(extraMinor) || extraMinor < 0)
    return { possible:false, months:null, totalInterest:null, items:[], horizonExceeded:false, invalid:true };
  const items = debts.map((d) => {
    const balance=Number(d.current_balance_minor ?? 0), minimum=Number(d.minimum_payment_minor ?? 0), apr=Number(d.apr_basis_points ?? 0);
    return {id:d.id,name:d.name,balance,minimum,apr,interest:0,paidOffMonth:balance===0?0:null};
  });
  if (!items.length) return {possible:true,months:0,totalInterest:0,items:[],horizonExceeded:false};
  const originalMinimum=new Map(items.map(x=>[x.id,x.minimum]));
  let totalInterest=0,months=0;
  while(items.some(x=>x.balance>0)&&months<1200){
    months++;
    for(const item of items){
      if(item.balance<=0)continue;
      const interest=Math.round(item.balance*item.apr/120000);
      if(!Number.isSafeInteger(interest)||!Number.isSafeInteger(item.balance+interest)||!Number.isSafeInteger(item.interest+interest)||!Number.isSafeInteger(totalInterest+interest))
        return {possible:false,months:null,totalInterest:null,items,horizonExceeded:true,invalid:true};
      item.balance+=interest;item.interest+=interest;totalInterest+=interest;
    }
    let extra=extraMinor+items.filter(x=>x.paidOffMonth!==null&&x.paidOffMonth<months).reduce((sum,x)=>sum+(originalMinimum.get(x.id)||0),0);
    if(!Number.isSafeInteger(extra))return {possible:false,months:null,totalInterest:null,items,horizonExceeded:true,invalid:true};
    for(const item of items){
      if(item.balance<=0)continue;
      const payment=Math.min(item.balance,item.minimum);item.balance-=payment;
      if(item.balance===0&&item.paidOffMonth===null)item.paidOffMonth=months;
    }
    const priority=items.filter(x=>x.balance>0).sort((a,b)=>strategy==="snowball"?(a.balance-b.balance)||(b.apr-a.apr):(b.apr-a.apr)||(a.balance-b.balance));
    for(const item of priority){
      if(extra<=0)break;
      const payment=Math.min(item.balance,extra);item.balance-=payment;extra-=payment;
      if(item.balance===0&&item.paidOffMonth===null)item.paidOffMonth=months;
    }
  }
  const possible=!items.some(x=>x.balance>0);
  return {possible,months:possible?months:null,totalInterest:possible?totalInterest:null,items:items.sort((a,b)=>(a.paidOffMonth??1201)-(b.paidOffMonth??1201)),horizonExceeded:!possible,invalid:false};
}
