import Big from 'big.js'
export const eth = (value: string) =>
  new Big(value)
    .toFixed()
    .replace(/(\.\d*?)0+$/, '$1')
    .replace(/\.$/, '')
export const sumEth = (values: string[]) =>
  values.reduce((sum, value) => sum.plus(value), new Big(0)).toFixed()
