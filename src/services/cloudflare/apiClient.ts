// Cloudflare Workers API Client

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:8787/api/v1';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: any;
  headers?: Record<string, string>;
}

class CloudflareAPI {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    token: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const { method = 'GET', body, headers = {} } = options;

    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...headers,
    };

    const url = `${this.baseUrl}${endpoint}`;

    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || errorData.error || `HTTP ${response.status}: ${response.statusText}`
      );
    }

    // Handle empty responses (e.g., 204 No Content)
    if (response.status === 204) {
      return {} as T;
    }

    return response.json();
  }

  // GET request
  async get<T>(endpoint: string, token: string, params?: URLSearchParams): Promise<T> {
    const url = params ? `${endpoint}?${params.toString()}` : endpoint;
    return this.request<T>(url, token, { method: 'GET' });
  }

  // POST request
  async post<T>(endpoint: string, token: string, body: any): Promise<T> {
    return this.request<T>(endpoint, token, { method: 'POST', body });
  }

  // PUT request
  async put<T>(endpoint: string, token: string, body: any): Promise<T> {
    return this.request<T>(endpoint, token, { method: 'PUT', body });
  }

  // PATCH request
  async patch<T>(endpoint: string, token: string, body: any): Promise<T> {
    return this.request<T>(endpoint, token, { method: 'PATCH', body });
  }

  // DELETE request
  async delete<T>(endpoint: string, token: string): Promise<T> {
    return this.request<T>(endpoint, token, { method: 'DELETE' });
  }

  // Auth
  async verifyToken(token: string) {
    return this.post<{ uid: string; email: string; displayName: string; groupId: string | null; role: string }>(
      '/auth/verify',
      token,
      {}
    );
  }

  // Groups
  async createGroup(token: string, groupName: string) {
    return this.post<{ groupId: string; groupName: string }>('/groups', token, { groupName });
  }

  async getGroup(token: string, groupId: string) {
    return this.get<{ groupId: string; groupName: string; adminUid: string; memberCount: number }>(
      `/groups/${groupId}`,
      token
    );
  }

  // Invitations
  async createInvitation(token: string, groupId: string, email: string) {
    return this.post<{ invitationId: string; token: string; expiresAt: string }>(
      `/groups/${groupId}/invitations`,
      token,
      { email }
    );
  }

  async getInvitations(token: string, groupId: string) {
    return this.get<{ invitations: any[] }>(`/groups/${groupId}/invitations`, token);
  }

  async revokeInvitation(token: string, groupId: string, invitationId: string) {
    return this.delete(`/groups/${groupId}/invitations/${invitationId}`, token);
  }

  async acceptInvitation(token: string, invitationToken: string) {
    return this.post<{ groupId: string; role: string }>(
      `/invitations/${invitationToken}/accept`,
      token,
      {}
    );
  }

  // Members
  async getMembers(token: string, groupId: string) {
    return this.get<{ members: any[] }>(`/groups/${groupId}/members`, token);
  }

  async removeMember(token: string, groupId: string, uid: string) {
    return this.delete(`/groups/${groupId}/members/${uid}`, token);
  }

  // Photos
  async getUploadUrl(token: string, groupId: string, fileName: string, mimeType: string, fileSize: number, albumId?: string) {
    return this.post<{ uploadUrl: string; photoId: string; objectKey: string; expiresAt: string }>(
      `/groups/${groupId}/photos/upload-url`,
      token,
      { fileName, mimeType, fileSize, albumId }
    );
  }

  async completeUpload(token: string, groupId: string, photoData: any) {
    return this.post<{ photoId: string; status: string }>(
      `/groups/${groupId}/photos/complete`,
      token,
      photoData
    );
  }

  async getPhotos(token: string, groupId: string, params?: URLSearchParams) {
    return this.get<{ photos: any[]; nextCursor: string | null; hasMore: boolean }>(
      `/groups/${groupId}/photos`,
      token,
      params
    );
  }

  async getPhoto(token: string, groupId: string, photoId: string) {
    return this.get<{ photoId: string; uploaderUid: string; thumbnailUrl: string }>(
      `/groups/${groupId}/photos/${photoId}`,
      token
    );
  }

  async getDownloadUrl(token: string, groupId: string, photoId: string) {
    return this.post<{ downloadUrl: string; expiresAt: string }>(
      `/groups/${groupId}/photos/${photoId}/download-url`,
      token,
      {}
    );
  }

  async deletePhoto(token: string, groupId: string, photoId: string) {
    return this.delete(`/groups/${groupId}/photos/${photoId}`, token);
  }

  // Albums
  async createAlbum(token: string, groupId: string, name: string, description?: string, coverPhotoId?: string) {
    return this.post<{ albumId: string; name: string }>(
      `/groups/${groupId}/albums`,
      token,
      { name, description, coverPhotoId }
    );
  }

  async getAlbums(token: string, groupId: string) {
    return this.get<{ albums: any[] }>(`/groups/${groupId}/albums`, token);
  }

  async getAlbum(token: string, groupId: string, albumId: string) {
    return this.get<{ albumId: string; name: string; photos: any[] }>(
      `/groups/${groupId}/albums/${albumId}`,
      token
    );
  }

  async updateAlbum(token: string, groupId: string, albumId: string, data: any) {
    return this.patch<{ albumId: string }>(
      `/groups/${groupId}/albums/${albumId}`,
      token,
      data
    );
  }

  async deleteAlbum(token: string, groupId: string, albumId: string) {
    return this.delete(`/groups/${groupId}/albums/${albumId}`, token);
  }

  async addPhotoToAlbum(token: string, groupId: string, albumId: string, photoId: string) {
    return this.post<{ success: boolean }>(
      `/groups/${groupId}/albums/${albumId}/photos`,
      token,
      { photoId }
    );
  }

  async removePhotoFromAlbum(token: string, groupId: string, albumId: string, photoId: string) {
    return this.delete(`/groups/${groupId}/albums/${albumId}/photos/${photoId}`, token);
  }

  // Storage
  async getStorageUsage(token: string, groupId: string) {
    return this.get<{ totalBytes: number; photoCount: number }>(
      `/groups/${groupId}/storage-usage`,
      token
    );
  }
}

// Export singleton instance
export const CloudflareAPI = new CloudflareAPI();

// Export class for testing
export { CloudflareAPI as CloudflareAPIClass };