export interface OrderItem {
  name: string;
  price: number;
}

export interface OrderRequest {
  items: OrderItem[];
  total: number;
}

export type MessageStatus = "sending" | "sent" | "failed";

export interface Message {
  id: string;
  senderId: number;
  text: string;
  time: string;
  clientTempId?: string;
  status?: MessageStatus;
  orderRequest?: OrderRequest;
}

export interface Thread {
  id: number;

  name: string;

  isGroup: boolean;

  sellerId?: number | null;

  members: {
    id: number;
    username: string;
    sellerId?: number | null;
  }[];

  initials: string;

  online: boolean;

  unread: number;

  distance: number;
  distanceLabel: string;

  preview: string;

  time: string;

  messages: Message[];
}

