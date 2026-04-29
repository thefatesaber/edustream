'use client';

import { Store } from './store';

function getAuth() {
  const s = Store.getSettings();
  return { matricule: s.matricule, password: s.password };
}

export interface FriendData {
  matricule: string;
  displayName: string;
  avatar: string;
  xp: number;
  streak: number;
  since?: number;
}

export interface IncomingRequest {
  fromMatricule: string;
  fromName: string;
  fromAvatar: string;
  sentAt: number;
}

export interface OutgoingRequest {
  toMatricule: string;
  toName: string;
  sentAt: number;
}

export interface FriendListData {
  friends: FriendData[];
  incomingRequests: IncomingRequest[];
  outgoingRequests: OutgoingRequest[];
}

export async function searchUser(query: string): Promise<FriendData[]> {
  const { matricule } = getAuth();
  const res = await fetch(`/api/db/friends/search?q=${encodeURIComponent(query)}&matricule=${encodeURIComponent(matricule)}`);
  if (!res.ok) return [];
  const { results } = await res.json();
  return results;
}

export async function getFriendList(): Promise<FriendListData> {
  const { matricule, password } = getAuth();
  if (!matricule || !password) return { friends: [], incomingRequests: [], outgoingRequests: [] };
  const res = await fetch(`/api/db/friends/list?matricule=${encodeURIComponent(matricule)}&password=${encodeURIComponent(password)}`);
  if (!res.ok) return { friends: [], incomingRequests: [], outgoingRequests: [] };
  return res.json();
}

export async function sendFriendRequest(targetMatricule: string): Promise<{ success: boolean; autoAccepted?: boolean; error?: string }> {
  const { matricule, password } = getAuth();
  const res = await fetch('/api/db/friends/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ matricule, password, targetMatricule }),
  });
  return res.json();
}

export async function cancelFriendRequest(targetMatricule: string): Promise<{ success: boolean }> {
  const { matricule, password } = getAuth();
  const res = await fetch('/api/db/friends/request', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ matricule, password, targetMatricule }),
  });
  return res.json();
}

export async function respondToRequest(fromMatricule: string, action: 'accept' | 'decline'): Promise<{ success: boolean }> {
  const { matricule, password } = getAuth();
  const res = await fetch('/api/db/friends/respond', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ matricule, password, fromMatricule, action }),
  });
  return res.json();
}

export async function removeFriend(friendMatricule: string): Promise<{ success: boolean }> {
  const { matricule, password } = getAuth();
  const res = await fetch('/api/db/friends/remove', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ matricule, password, friendMatricule }),
  });
  return res.json();
}
