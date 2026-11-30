import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type ApiItemType = 'LOST' | 'FOUND';
export type ApiItemCategory =
  | 'ACCESSORIES'
  | 'ELECTRONICS'
  | 'SCHOOL_SUPPLIES'
  | 'BOTTLES'
  | 'DOCUMENTS'
  | 'OTHER';

export interface ApiItemRecord {
  id: string;
  title: string;
  description: string | null;
  type: ApiItemType;
  category: ApiItemCategory;
  location: string;
  occurredAt: string;
  status: 'ACTIVE' | 'CLAIM_REQUESTED' | 'RETURNED';
  createdAt: string;
}

export interface CreateItemPayload {
  title: string;
  description?: string;
  type: ApiItemType;
  category: ApiItemCategory;
  location: string;
  occurredAt: string;
}

@Injectable({ providedIn: 'root' })
export class ItemsApiService {
  private readonly http = inject(HttpClient);

  listItems(): Observable<ApiItemRecord[]> {
    return this.http.get<ApiItemRecord[]>('/api/items?take=50');
  }

  createItem(payload: CreateItemPayload): Observable<ApiItemRecord> {
    return this.http.post<ApiItemRecord>('/api/items', payload);
  }
}
