# Layout Shell & Pages — 2026-03-04

## 요약
레이아웃 쉘(사이드바+헤더)과 5개 페이지 스캐폴딩 완료. 빌드 검증 통과.

## 변경
`src/app/layout.tsx` — Inter 폰트, 한국어 lang, TooltipProvider 래핑
`src/app/page.tsx` — /qa 리다이렉트
`src/components/layout/sidebar.tsx` — 데스크톱 고정 사이드바 + 모바일 Sheet 메뉴, 네비 4항목, Phase 배지
`src/components/layout/header.tsx` — 경로 기반 타이틀, 모바일 햄버거, 아바타
`src/app/(main)/layout.tsx` — Sidebar + Header + main 반응형 레이아웃
`src/app/(main)/qa/page.tsx` — 지식 Q&A 스캐폴드
`src/app/(main)/ontology/page.tsx` — 온톨로지 그래프 스캐폴드
`src/app/(main)/documents/page.tsx` — 문서 관리 스캐폴드
`src/app/(main)/documents/[id]/page.tsx` — 문서 상세 스캐폴드
`src/app/(main)/dashboard/page.tsx` — 대시보드 스캐폴드

## 검증
- `next build` 성공, 모든 라우트 정상 생성
- TypeScript 컴파일 에러 없음
