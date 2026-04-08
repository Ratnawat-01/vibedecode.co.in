import { ProjectFile } from '../types';
import { auth } from '../lib/firebase';

export async function fetchGithubRepo(url: string, token: string | null): Promise<ProjectFile[]> {
  try {
    const response = await fetch('/api/github/fetch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ url })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Failed to fetch repository' }));
      throw new Error(errorData.error || 'Failed to fetch repository');
    }

    return await response.json();
  } catch (error: any) {
    console.error('GitHub fetch failed:', error);
    throw error;
  }
}
