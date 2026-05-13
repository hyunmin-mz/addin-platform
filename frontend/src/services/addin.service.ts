import apiClient from './api';

export interface Addin {
  id: string;
  name: string;
  version: string;
  description: string;
  publisher: string;
  downloadUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAddinData {
  name: string;
  version: string;
  description: string;
  publisher: string;
  downloadUrl: string;
}

export interface UpdateAddinData {
  name?: string;
  version?: string;
  description?: string;
  publisher?: string;
  downloadUrl?: string;
  isActive?: boolean;
}

export const getAddins = async (): Promise<Addin[]> => {
  const response = await apiClient.get('/addins');
  return response.data;
};

export const getAddin = async (id: string): Promise<Addin> => {
  const response = await apiClient.get(`/addins/${id}`);
  return response.data;
};

export const createAddin = async (data: CreateAddinData): Promise<Addin> => {
  const response = await apiClient.post('/addins', data);
  return response.data;
};

export const updateAddin = async (id: string, data: UpdateAddinData): Promise<Addin> => {
  const response = await apiClient.put(`/addins/${id}`, data);
  return response.data;
};

export const deleteAddin = async (id: string): Promise<void> => {
  await apiClient.delete(`/addins/${id}`);
};
