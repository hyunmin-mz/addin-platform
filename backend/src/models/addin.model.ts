import { v4 as uuidv4 } from 'uuid';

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

export interface CreateAddinDto {
  name: string;
  version: string;
  description: string;
  publisher: string;
  downloadUrl: string;
}

export interface UpdateAddinDto {
  name?: string;
  version?: string;
  description?: string;
  publisher?: string;
  downloadUrl?: string;
  isActive?: boolean;
}

class AddinStore {
  private store: Map<string, Addin> = new Map();

  create(data: CreateAddinDto): Addin {
    const now = new Date().toISOString();
    const addin: Addin = {
      id: uuidv4(),
      name: data.name,
      version: data.version,
      description: data.description,
      publisher: data.publisher,
      downloadUrl: data.downloadUrl,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    this.store.set(addin.id, addin);
    return addin;
  }

  findAll(): Addin[] {
    return Array.from(this.store.values());
  }

  findById(id: string): Addin | undefined {
    return this.store.get(id);
  }

  update(id: string, data: UpdateAddinDto): Addin | undefined {
    const addin = this.store.get(id);
    if (!addin) return undefined;

    const allowedFields: (keyof UpdateAddinDto)[] = ['name', 'version', 'description', 'publisher', 'downloadUrl', 'isActive'];
    const sanitized: Partial<UpdateAddinDto> = {};
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        (sanitized as Record<string, unknown>)[field] = data[field];
      }
    }

    const updated: Addin = {
      ...addin,
      ...sanitized,
      updatedAt: new Date().toISOString(),
    };
    this.store.set(id, updated);
    return updated;
  }

  delete(id: string): boolean {
    return this.store.delete(id);
  }

  clear(): void {
    this.store.clear();
  }
}

export const addinStore = new AddinStore();
