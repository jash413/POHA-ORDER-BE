import { registerEnumType } from 'type-graphql';

export type OrderBy = 'sales_person' | 'broker' | 'person_of_party';
export type OrderStatus = 'pending' | 'proceed' | 'cancelled' | 'confirm';
export type OrderType = 'full' | 'part';
export type PartyType = 'old' | 'new';
export type TransportType = 'company' | 'our_truck';
export type PricePer = 'per_kg' | 'per_bag';

export const ORDER = {
  Full: 'full',
  Part: 'part',
};

/* eslint-disable no-unused-vars */
export enum Order {
  Full = 'full',
  Part = 'part',
}

// Register Order enum with TypeGraphQL
registerEnumType(Order, {
  name: 'Order',
});

export const PARTY = {
  Old: 'old',
  New: 'new',
};

export enum Party {
  Old = 'old',
  New = 'new',
}

// Register Party enum with TypeGraphQL
registerEnumType(Party, {
  name: 'Party',
});

export const STATUS = {
  Pending: 'pending',
  Proceed: 'proceed',
  Cancelled: 'cancelled',
  Confirm: 'confirm',
};

export enum Status {
  Pending = 'pending',
  Proceed = 'proceed',
  Cancelled = 'cancelled',
  Confirm = 'confirm',
}

// Register Status enum with TypeGraphQL
registerEnumType(Status, {
  name: 'Status',
});
export const TRANSPORT = {
  Company: 'company',
  OurTruck: 'our_truck',
};

export enum Transport {
  Company = 'company',
  OurTruck = 'our_truck',
}

// Register Transport enum with TypeGraphQL
registerEnumType(Transport, {
  name: 'Transport',
});
