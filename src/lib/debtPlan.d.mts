export type DebtInput = Record<string, any>;
export type DebtPlan = { possible:boolean; months:number|null; totalInterest:number|null; items:Array<{id:string;name:string;balance:number;minimum:number;apr:number;interest:number;paidOffMonth:number|null}>; horizonExceeded:boolean; invalid?:boolean };
export function simulateDebtPlan(debts:DebtInput[],strategy:string,extraMinor:number):DebtPlan;
