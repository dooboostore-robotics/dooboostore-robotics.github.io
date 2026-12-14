import 'reflect-metadata';
import { defineSwcAppAll, SwcAppInterface } from '@dooboostore/simple-web-component';
import { UrlUtils } from '@dooboostore/core';
import { serviceFactories } from '@/services';
import { pageFactories } from '@/pages';
import { componentFactories } from '@/components';
import defineShowcaseAppBody from '@/ShowcaseAppBody';

const w = window;

w.document.addEventListener('DOMContentLoaded', async () => {
  const container = Symbol('container');
  serviceFactories.forEach(s => s(container));

  await defineSwcAppAll(w);
  await defineShowcaseAppBody(w);

  const appElement = w.document.querySelector('#app') as SwcAppInterface;
  if (appElement && typeof appElement.connect === 'function') {
    appElement.connect({
      path: UrlUtils.getUrlPath(w.location) ?? '/',
      routeType: 'path',
      scrollRestoration: true, // 뒤로 · 앞으로 가기는 보던 자리로 (README 처럼 늦게 오는 내용도 기다렸다가)
      container: container,
      window: w,
      onStartedLazyDefineComponent: [...pageFactories, ...componentFactories],
    });
  } else {
    console.error('[Root] Failed to initialize SWC App: appElement.connect is not a function. Check Safari polyfill.');
  }
});
