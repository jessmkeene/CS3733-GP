import axios, { AxiosInstance } from 'axios';
/**
 * What you will find is that the Model class "vanishes" with your React application, and the
 * top-level React GUI object (i.e., the top-level boundary object) will maintain references
 * to the state that it works with.
 */
export class Constant {
    name:string
    value:number

    constructor(name:string, value:number) {
        this.name = name
        this.value = value
    }

    toString() {
        return this.name + "=" + this.value
    }
}

// Domain Entities
export interface User {
  userID: number;
  username: string;
  password: string;
  email: string;
}

export interface LoginInfo {
  username: string;
  password: string;
}

export interface List {
  listID: number;
  userID: number;
  listName: string;
  createdAt: Date;
  items: string[];
}

export interface ListItem {
  itemID: number;
  listID: number;
  itemName: string;
  quantity?: number;
  addedAt: Date;
}

export interface StoreChain {
  chainID: number;
  chainName: string;
  createdAt: Date;
  locations: string[];
}

export interface Store {
  storeID: number;
  chainID: number;
  storeName: string;
  location: string;
  createdAt: Date;
}

export interface Receipt {
  receiptID: number;
  receiptName: string;
  entries: ReceiptEntry[];
  submitted: boolean;
  total?: number;
}

export interface ReceiptEntry {
  item: string;
  price?: number;
}


export interface ActivityData {
  period: string;
  totalSpent: number;
  categories: string[];
}

// Dashboard Data
export interface DashboardData {
  username: string;
  lists: List[];
  totalLists?: number;
  totalItems?: number;
  recentLists?: List[];
  storeChains?: StoreChain[];
}