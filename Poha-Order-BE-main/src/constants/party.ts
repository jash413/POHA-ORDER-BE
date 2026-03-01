import { registerEnumType } from 'type-graphql';

export enum Payment {
  _PREPAID = 'prepaid',
  _POSTPAID = 'postpaid',
}

registerEnumType(Payment, {
  name: 'Payment',
});

export type PaymentType = 'prepaid' | 'postpaid';
