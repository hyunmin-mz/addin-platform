export interface IAddin {
    id: string;
    name: string;
    version: string;
    description: string;
    publisher: string;
    downloadUrl: string;
    createdAt: string;
    updatedAt: string;
}
export interface IUser {
    id: string;
    email: string;
    name: string;
    organization: string;
}
export interface IAddinEvent {
    eventId: string;
    userId: string;
    addinId: string;
    eventType: string;
    timestamp: string;
    metadata: Record<string, unknown>;
}
