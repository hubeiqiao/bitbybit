class AudioStorageDB {
  private dbName = 'SpeakCoachAudio';
  private version = 1;
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = () => {
        const db = request.result;
        
        if (!db.objectStoreNames.contains('recordings')) {
          const recordingStore = db.createObjectStore('recordings', { keyPath: 'id' });
          recordingStore.createIndex('userId', 'userId', { unique: false });
          recordingStore.createIndex('timestamp', 'timestamp', { unique: false });
          recordingStore.createIndex('uploaded', 'uploaded', { unique: false });
        }
        
        if (!db.objectStoreNames.contains('chunks')) {
          const chunkStore = db.createObjectStore('chunks', { keyPath: 'id' });
          chunkStore.createIndex('recordingId', 'recordingId', { unique: false });
          chunkStore.createIndex('sequence', 'sequence', { unique: false });
        }
      };
    });
  }

  async saveChunk(recordingId: string, chunkData: Blob, sequence: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    const transaction = this.db.transaction(['chunks'], 'readwrite');
    const store = transaction.objectStore('chunks');
    
    const chunk = {
      id: `${recordingId}_${sequence}`,
      recordingId,
      sequence,
      data: chunkData,
      timestamp: Date.now()
    };
    
    return new Promise((resolve, reject) => {
      const request = store.put(chunk);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getChunks(recordingId: string): Promise<Blob[]> {
    if (!this.db) throw new Error('Database not initialized');
    
    const transaction = this.db.transaction(['chunks'], 'readonly');
    const store = transaction.objectStore('chunks');
    const index = store.index('recordingId');
    
    return new Promise((resolve, reject) => {
      const chunks: Array<{ sequence: number; data: Blob }> = [];
      
      const request = index.openCursor(IDBKeyRange.only(recordingId));
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          chunks.push({
            sequence: cursor.value.sequence,
            data: cursor.value.data
          });
          cursor.continue();
        } else {
          chunks.sort((a, b) => a.sequence - b.sequence);
          resolve(chunks.map(chunk => chunk.data));
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async saveRecording(id: string, userId: string, metadata: any): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    const transaction = this.db.transaction(['recordings'], 'readwrite');
    const store = transaction.objectStore('recordings');
    
    const recording = {
      id,
      userId,
      timestamp: Date.now(),
      uploaded: false,
      metadata,
      createdAt: new Date().toISOString()
    };
    
    return new Promise((resolve, reject) => {
      const request = store.put(recording);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getRecording(id: string): Promise<any | null> {
    if (!this.db) throw new Error('Database not initialized');
    
    const transaction = this.db.transaction(['recordings'], 'readonly');
    const store = transaction.objectStore('recordings');
    
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async getPendingUploads(userId: string): Promise<any[]> {
    if (!this.db) throw new Error('Database not initialized');
    
    const transaction = this.db.transaction(['recordings'], 'readonly');
    const store = transaction.objectStore('recordings');
    const userIndex = store.index('userId');
    
    return new Promise((resolve, reject) => {
      const recordings: any[] = [];
      
      const request = userIndex.openCursor(IDBKeyRange.only(userId));
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          if (!cursor.value.uploaded) {
            recordings.push(cursor.value);
          }
          cursor.continue();
        } else {
          resolve(recordings);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async markAsUploaded(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    const transaction = this.db.transaction(['recordings'], 'readwrite');
    const store = transaction.objectStore('recordings');
    
    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const recording = getRequest.result;
        if (recording) {
          recording.uploaded = true;
          recording.uploadedAt = new Date().toISOString();
          const putRequest = store.put(recording);
          putRequest.onsuccess = () => resolve();
          putRequest.onerror = () => reject(putRequest.error);
        } else {
          resolve();
        }
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  async assembleRecording(recordingId: string): Promise<Blob> {
    const chunks = await this.getChunks(recordingId);
    if (chunks.length === 0) {
      throw new Error('No chunks found for recording');
    }
    
    return new Blob(chunks, { type: chunks[0].type });
  }

  async clearChunks(recordingId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    
    const transaction = this.db.transaction(['chunks'], 'readwrite');
    const store = transaction.objectStore('chunks');
    const index = store.index('recordingId');
    
    return new Promise((resolve, reject) => {
      const request = index.openKeyCursor(IDBKeyRange.only(recordingId));
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          store.delete(cursor.primaryKey);
          cursor.continue();
        } else {
          resolve();
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async requestPersistentStorage(): Promise<boolean> {
    if ('storage' in navigator && 'persist' in navigator.storage) {
      try {
        return await navigator.storage.persist();
      } catch (error) {
        console.warn('Failed to request persistent storage:', error);
        return false;
      }
    }
    return false;
  }

  async getStorageEstimate(): Promise<StorageEstimate | null> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      try {
        return await navigator.storage.estimate();
      } catch (error) {
        console.warn('Failed to get storage estimate:', error);
        return null;
      }
    }
    return null;
  }
}

export const audioStorage = new AudioStorageDB();