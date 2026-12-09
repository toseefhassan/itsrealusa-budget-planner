export type DebtInput = { id:string; name:string; current_balance_minor:number; minimum_payment_minor:number; apr_basis_points:number };
export type DebtPlan = { possible:boolean; months:number|null; totalInterest:number|null; items:Array<{id:string;name:string;balance:number;minimum:number;apr:number;interest:number;paidOffMonth:number|null}>; horizonExceeded:boolean; invalid?:boolean };
export function simulateDebtPlan(debts:DebtInput[],strategy:string,extraMinor:number):DebtPlan;
