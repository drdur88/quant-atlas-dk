// Display nonzero values without rounding away the sign used by the decision.
// Input is a fractional return, e.g. 0.01 = 1%. No model or decision change.
export function signedReturn(value,unit='percent'){
 const small=value!==0&&Math.abs(value)<.000005
 const options={signDisplay:'exceptZero',...(small?{maximumSignificantDigits:3}:{minimumFractionDigits:3,maximumFractionDigits:3})}
 return new Intl.NumberFormat('da-DK',{...options,...(unit==='percent'?{style:'percent'}:{})}).format(unit==='percent'?value:value*100)
}
