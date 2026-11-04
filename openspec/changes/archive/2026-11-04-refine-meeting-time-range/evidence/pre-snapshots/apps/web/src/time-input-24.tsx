import type {InputHTMLAttributes,Ref} from 'react';

const pattern='([01][0-9]|2[0-3]):[0-5][0-9]';
export const TIME_24_HINT='Время в формате ЧЧ:ММ (00:00–23:59)';
/** Draft eligibility only; semantic domain validation remains authoritative. */
export function isOptionalTime24(value:string):boolean {
 return value===''||(value.length===5&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value));
}
type Props=Omit<InputHTMLAttributes<HTMLInputElement>,'type'|'inputMode'|'pattern'|'maxLength'|'placeholder'|'value'> & {value:string;ref?:Ref<HTMLInputElement>};
/** Native time controls can render AM/PM irrespective of their canonical value. */
export function TimeInput24(props:Props){
 return <input {...props} type="text" inputMode="numeric" placeholder="ЧЧ:ММ" maxLength={5} pattern={pattern} title={TIME_24_HINT} aria-invalid={!isOptionalTime24(props.value)}/>;
}
