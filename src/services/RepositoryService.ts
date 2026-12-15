import { Sim } from '@dooboostore/simple-boot';
import { ConstructorType } from '@dooboostore/core';
import { ORG_URL } from '@/data/repos';

export namespace RepositoryService {
  export const SYMBOL = Symbol('RepositoryService');
}

export interface RepositoryService {
  getReadme(repoId: string): Promise<string>;
  // 한국어 README (README_KO.md). 없으면 null
  getReadmeKo(repoId: string): Promise<string | null>;
}

export default (container: symbol): ConstructorType<any> => {
  @Sim({ symbol: RepositoryService.SYMBOL, container: container })
  class RepositoryServiceImp implements RepositoryService {
    // 저장소마다 main 브랜치의 README 를 raw 로 받는다 (API 호출이 아니라 rate limit 없음)
    private rawBaseUrl = 'https://raw.githubusercontent.com/' + ORG_URL.replace('https://github.com/', '');

    async getReadme(repoId: string): Promise<string> {
      const readmeVariants = ['README.md', 'README.MD'];
      for (const variant of readmeVariants) {
        try {
          const response = await fetch(`${this.rawBaseUrl}/${repoId}/main/${variant}`);
          if (response.ok) return await response.text();
        } catch (e) {
          console.warn(`[RepositoryService] Failed to fetch ${repoId}/${variant}`);
        }
      }
      throw new Error(`Could not find README for ${repoId}`);
    }

    async getReadmeKo(repoId: string): Promise<string | null> {
      try {
        const response = await fetch(`${this.rawBaseUrl}/${repoId}/main/README_KO.md`);
        return response.ok ? await response.text() : null;
      } catch (e) {
        return null;
      }
    }
  }

  return RepositoryServiceImp;
};
