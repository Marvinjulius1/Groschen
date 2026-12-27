/** 1078 wird 1.078. */
export const tausend = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
