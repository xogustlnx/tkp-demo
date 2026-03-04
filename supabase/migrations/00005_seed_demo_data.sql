-- TKP v2.0 데모 시드 데이터: 산업용 용접 작업 도메인

-- ===== EXPERTS =====
INSERT INTO ontology_nodes (id, node_type, title, description, metadata, source, confidence, verified) VALUES
('a1000001-0000-0000-0000-000000000001', 'expert', '김철수 마스터 용접사', 'TIG 용접 전문가, 30년 경력', '{"name": "김철수", "domain": "TIG 용접", "years_experience": 30, "affiliation": "한림중공업"}', 'manual', 1.0, true),
('a1000001-0000-0000-0000-000000000002', 'expert', '박영희 구조 엔지니어', '구조물 건전성 평가 전문', '{"name": "박영희", "domain": "구조 건전성", "years_experience": 25, "affiliation": "한림중공업"}', 'manual', 1.0, true),
('a1000001-0000-0000-0000-000000000003', 'expert', '이상민 안전 검사관', 'FMEA 인증, 산업안전 20년', '{"name": "이상민", "domain": "산업 안전", "years_experience": 20, "affiliation": "한림중공업"}', 'manual', 1.0, true),
('a1000001-0000-0000-0000-000000000004', 'expert', '최정우 금속공학 박사', '재료과학, 용접 야금학 전공', '{"name": "최정우", "domain": "금속공학", "years_experience": 15, "affiliation": "한국재료연구원"}', 'manual', 1.0, true),
('a1000001-0000-0000-0000-000000000005', 'expert', '정민서 공정 엔지니어', '용접 자동화 및 공정 최적화', '{"name": "정민서", "domain": "용접 자동화", "years_experience": 12, "affiliation": "한림중공업"}', 'manual', 1.0, true);

-- ===== CONCEPTS =====
INSERT INTO ontology_nodes (id, node_type, title, description, metadata, source, confidence, verified) VALUES
('b2000001-0000-0000-0000-000000000001', 'concept', '열영향부 (HAZ)', '용접열에 의해 모재의 조직과 성질이 변화된 영역. 경도 증가, 인성 저하 위험.', '{"domain": "용접 야금", "definition": "Heat Affected Zone - 용접열 영향으로 조직 변태가 발생한 모재 영역", "aliases": ["HAZ", "Heat Affected Zone"]}', 'extracted', 0.95, true),
('b2000001-0000-0000-0000-000000000002', 'concept', '수소 취성', '수소 원자가 금속 격자에 침투하여 균열을 유발하는 현상. 고강도강에서 위험.', '{"domain": "재료 결함", "definition": "Hydrogen Embrittlement - 수소에 의한 재료의 취화 현상", "aliases": ["수소취화", "Hydrogen Cracking"]}', 'extracted', 0.92, true),
('b2000001-0000-0000-0000-000000000003', 'concept', '층간 온도 (Interpass Temperature)', '다층 용접 시 각 패스 사이의 최대 허용 온도. 재질별 상이.', '{"domain": "용접 파라미터", "definition": "Interpass Temperature - 다층 용접에서 패스 간 유지해야 할 온도 범위"}', 'extracted', 0.88, true),
('b2000001-0000-0000-0000-000000000004', 'concept', '잔류 응력', '용접 후 냉각 과정에서 불균일한 열팽창/수축으로 발생하는 내부 응력.', '{"domain": "용접 역학", "definition": "Residual Stress - 용접 후 잔존하는 내부 응력", "aliases": ["Residual Stress"]}', 'extracted', 0.90, true),
('b2000001-0000-0000-0000-000000000005', 'concept', '예열 온도 (Preheat Temperature)', '용접 전 모재를 가열하는 온도. 수소 취성, 경화 조직 방지.', '{"domain": "용접 파라미터", "definition": "Preheat Temperature - 용접 전 모재 예열 온도"}', 'extracted', 0.93, true),
('b2000001-0000-0000-0000-000000000006', 'concept', 'PWHT (후열처리)', '용접 후 잔류응력 제거를 위한 열처리. ASME 규격에 따라 필수.', '{"domain": "용접 후처리", "definition": "Post Weld Heat Treatment - 용접 후 열처리", "aliases": ["후열처리", "Post Weld Heat Treatment"]}', 'extracted', 0.91, true),
('b2000001-0000-0000-0000-000000000007', 'concept', '용접 변형 (Distortion)', '용접열에 의한 구조물의 변형. 각변형, 종수축, 횡수축.', '{"domain": "용접 결함", "definition": "Welding Distortion - 용접열에 의한 구조물 변형"}', 'extracted', 0.87, true),
('b2000001-0000-0000-0000-000000000008', 'concept', '기공 (Porosity)', '용접 금속 내에 가스가 갇혀 형성된 구멍. 보호가스 불량이 주원인.', '{"domain": "용접 결함", "definition": "Porosity - 용접부 내부의 가스 기공", "aliases": ["Porosity", "블로홀"]}', 'extracted', 0.89, true),
('b2000001-0000-0000-0000-000000000009', 'concept', '용입 깊이 (Penetration)', '용접 금속이 모재에 침투한 깊이. 강도에 직결.', '{"domain": "용접 품질", "definition": "Weld Penetration - 용접부의 모재 침투 깊이"}', 'extracted', 0.86, true),
('b2000001-0000-0000-0000-000000000010', 'concept', '보호가스 유량', '용접부를 대기로부터 보호하는 가스의 유량. 아르곤, CO2 등.', '{"domain": "용접 파라미터", "definition": "Shielding Gas Flow Rate - 용접 보호가스 유량"}', 'extracted', 0.85, true),
('b2000001-0000-0000-0000-000000000011', 'concept', '아크 안정성', '용접 아크의 안정적 유지 상태. 전류, 전압, 가스 유량에 의존.', '{"domain": "용접 품질", "definition": "Arc Stability - 용접 아크의 안정성 정도"}', 'extracted', 0.84, true),
('b2000001-0000-0000-0000-000000000012', 'concept', '용접봉 선정', '모재 재질에 맞는 용접봉/와이어 선택. 오선정 시 결함 발생.', '{"domain": "용접 재료", "definition": "Filler Metal Selection - 모재에 적합한 용접 소모재 선택"}', 'extracted', 0.90, true),
('b2000001-0000-0000-0000-000000000013', 'concept', '용접 비드 형상', '용접부의 외관 형상. 볼록 비드, 오목 비드, 균일성.', '{"domain": "용접 품질", "definition": "Weld Bead Geometry - 용접부 외관 형상"}', 'extracted', 0.83, true),
('b2000001-0000-0000-0000-000000000014', 'concept', '슬래그 혼입', '용접 슬래그가 용접금속 내에 갇히는 결함. 다층 용접 시 주의.', '{"domain": "용접 결함", "definition": "Slag Inclusion - 용접부 내 슬래그 잔류 결함"}', 'extracted', 0.88, true),
('b2000001-0000-0000-0000-000000000015', 'concept', 'NPSH 마진', '펌프의 순흡입수두 여유. 공동현상 방지를 위한 설계 요소.', '{"domain": "배관 설계", "definition": "Net Positive Suction Head Margin - 펌프 캐비테이션 방지 여유"}', 'extracted', 0.82, true);

-- ===== PROCEDURES =====
INSERT INTO ontology_nodes (id, node_type, title, description, metadata, source, confidence, verified) VALUES
('c3000001-0000-0000-0000-000000000001', 'procedure', 'SOP-001: SUS 파이프 TIG 용접', '스테인리스강 배관 TIG 용접 표준 작업 절차', '{"steps": ["1. 용접 이음부 청소 및 피팅", "2. 퍼지가스 주입 (Ar 99.99%)", "3. 예열 확인 (필요 시)", "4. 루트 패스 용접", "5. 층간 온도 확인", "6. 필러 패스 및 캡 패스", "7. 후열처리 (필요 시)", "8. 비파괴 검사"], "tools_required": ["TIG 용접기", "아르곤 가스", "온도계", "연마기"], "safety_notes": "보호가스 환기 필수, 자외선 차단 용접면 착용"}', 'manual', 0.95, true),
('c3000001-0000-0000-0000-000000000002', 'procedure', 'SOP-002: 용접 전 재료 검사', '용접 시작 전 모재 및 소모재 검사 절차', '{"steps": ["1. 모재 성적서 확인", "2. 용접봉 재질 확인", "3. 모재 표면 결함 검사", "4. 개선 형상 확인", "5. 용접봉 건조 상태 확인"], "tools_required": ["버니어캘리퍼스", "각도계", "표면 거칠기 측정기"]}', 'manual', 0.92, true),
('c3000001-0000-0000-0000-000000000003', 'procedure', 'SOP-003: 층간 온도 모니터링', '다층 용접 시 층간 온도 측정 및 관리 절차', '{"steps": ["1. 접촉식 온도계 교정 확인", "2. 용접부 표면 온도 측정 (비드 중앙에서 25mm 떨어진 위치)", "3. 규격 상한 온도와 비교", "4. 초과 시 자연 냉각 대기", "5. 기록지 작성"], "conditions": "SUS 316L: 150°C 이하, 탄소강: 230°C 이하"}', 'manual', 0.90, true),
('c3000001-0000-0000-0000-000000000004', 'procedure', 'SOP-004: 비파괴 검사 프로토콜', '방사선(RT), 초음파(UT), 침투(PT) 검사 절차', '{"steps": ["1. 검사 방법 선정 (규격에 따라)", "2. 표면 전처리", "3. 검사 실시", "4. 결과 판독 및 기록", "5. 불합격 시 보수 용접 의뢰"], "tools_required": ["X-ray 장비", "UT 프로브", "PT 시약"]}', 'manual', 0.93, true),
('c3000001-0000-0000-0000-000000000005', 'procedure', 'SOP-005: 탄소강 PWHT 절차', '탄소강 용접 후 후열처리 표준 절차', '{"steps": ["1. PWHT 필요 여부 판단 (두께, 재질)", "2. 가열 속도 설정 (최대 200°C/h)", "3. 유지 온도 도달 확인 (580-620°C)", "4. 유지 시간 준수 (인치당 1시간)", "5. 냉각 속도 관리 (최대 260°C/h)", "6. 열전대 배치 및 기록지 출력"], "safety_notes": "ASME Sec. VIII 준수"}', 'manual', 0.94, true),
('c3000001-0000-0000-0000-000000000006', 'procedure', 'SOP-006: 긴급 화기 작업 허가', '비정상 상황에서의 화기 작업 허가 절차', '{"steps": ["1. 작업 허가서 작성", "2. 가연물 제거 확인", "3. 소화기 비치", "4. 감시인 배치", "5. 작업 완료 후 30분 감시"], "safety_notes": "가스 농도 측정 필수, 밀폐 공간 진입 금지"}', 'manual', 0.96, true),
('c3000001-0000-0000-0000-000000000007', 'procedure', 'SOP-007: 용접 보수 절차', '불합격 용접부 보수 작업 표준 절차', '{"steps": ["1. 결함 위치 및 범위 확인", "2. 결함부 제거 (그라인딩/가우징)", "3. NDT로 제거 확인", "4. 보수 용접 실시", "5. 재검사 (NDT)"], "safety_notes": "동일 부위 3회 이상 보수 시 설계팀 협의"}', 'manual', 0.91, true),
('c3000001-0000-0000-0000-000000000008', 'procedure', 'SOP-008: 용접봉 관리 프로토콜', '용접 소모재 저장 및 관리 절차', '{"steps": ["1. 입고 검수 (성적서, 로트 번호)", "2. 건조로 보관 (저수소계: 300-350°C)", "3. 출고 시 건조 확인", "4. 현장 노출 시간 관리 (최대 4시간)", "5. 미사용 용접봉 재건조 또는 폐기"], "conditions": "습기 흡수 시 수소 취성 위험 증가"}', 'manual', 0.93, true),
('c3000001-0000-0000-0000-000000000009', 'procedure', 'SOP-009: 용접사 자격 시험', '용접사 기량 검증 및 자격 유지 절차', '{"steps": ["1. 시험 자재 및 치공구 준비", "2. 시험 용접 실시", "3. 외관 검사", "4. 방사선 검사", "5. 기계 시험 (인장, 굴곡)", "6. 합격 여부 판정 및 기록"]}', 'manual', 0.90, true),
('c3000001-0000-0000-0000-000000000010', 'procedure', 'SOP-010: 개선 가공 표준', '용접 이음부 개선(groove) 가공 규격', '{"steps": ["1. 개선 각도 확인 (V형: 60°, U형: 20°)", "2. 루트 간격 설정 (1.6-3.2mm)", "3. 루트면 가공 (0.8-1.6mm)", "4. 치수 검사", "5. 청소 및 이물질 제거"]}', 'manual', 0.89, true);

-- ===== INCIDENTS =====
INSERT INTO ontology_nodes (id, node_type, title, description, metadata, source, confidence, verified) VALUES
('d4000001-0000-0000-0000-000000000001', 'incident', '3공장 배관 용접부 파열 (2024-03)', '가동 중 배관 용접부에서 누설 발생, 긴급 정지', '{"date": "2024-03-15", "severity": "high", "resolution": "용접부 전체 교체 및 SOP-001 개정", "root_cause": "층간 온도 미관리로 인한 예민화(sensitization) 발생"}', 'manual', 0.95, true),
('d4000001-0000-0000-0000-000000000002', 'incident', '헤더 수소 균열 발견 (2024-06)', '정기 검사 중 고압 헤더 용접부에서 수소 유기 균열 감지', '{"date": "2024-06-22", "severity": "critical", "resolution": "PWHT 재실시 및 용접봉 관리 강화", "root_cause": "저수소계 용접봉 건조 관리 미흡"}', 'manual', 0.93, true),
('d4000001-0000-0000-0000-000000000003', 'incident', '판 조립 과대 변형 (2024-08)', '대형 판재 용접 후 허용치 초과 변형 발생', '{"date": "2024-08-10", "severity": "medium", "resolution": "역변형법 적용 및 용접 순서 재수립", "root_cause": "용접 순서 미준수로 불균일 잔류응력 발생"}', 'manual', 0.90, true),
('d4000001-0000-0000-0000-000000000004', 'incident', 'RT 검사 기공 클러스터 (2024-09)', '방사선 검사에서 용접부 내 기공 집중 발견', '{"date": "2024-09-05", "severity": "medium", "resolution": "보호가스 유량 재조정 및 노즐 교체", "root_cause": "보호가스 유량 부족 및 노즐 막힘"}', 'manual', 0.88, true),
('d4000001-0000-0000-0000-000000000005', 'incident', 'PPE 미착용 화상 사고 (2024-11)', '용접 작업 중 보호장갑 미착용으로 화상', '{"date": "2024-11-12", "severity": "medium", "resolution": "안전교육 재실시 및 PPE 점검 강화", "root_cause": "개인보호구 착용 미준수"}', 'manual', 0.96, true),
('d4000001-0000-0000-0000-000000000006', 'incident', '316L 용접봉 오사용 (2025-01)', 'SUS 316L 용접에 일반 SUS 308 용접봉 사용', '{"date": "2025-01-08", "severity": "high", "resolution": "해당 용접부 전량 제거 및 재시공", "root_cause": "용접봉 관리 라벨링 오류"}', 'manual', 0.94, true),
('d4000001-0000-0000-0000-000000000007', 'incident', 'PWHT 온도 이탈 (2025-02)', '후열처리 중 설정 온도 상한 초과 (640°C)', '{"date": "2025-02-20", "severity": "high", "resolution": "재열처리 및 경도 검사, 열전대 교정", "root_cause": "열전대 불량으로 온도 과승"}', 'manual', 0.91, true),
('d4000001-0000-0000-0000-000000000008', 'incident', 'HAZ 경도 규격 초과 (2025-04)', 'HAZ 경도 측정 결과 HV350 초과 (규격: HV350 이하)', '{"date": "2025-04-15", "severity": "high", "resolution": "추가 PWHT 실시, 예열 온도 상향 조정", "root_cause": "예열 온도 부족으로 마르텐사이트 변태"}', 'manual', 0.92, true),
('d4000001-0000-0000-0000-000000000009', 'incident', '현장 용접 아크 블로우 (2025-07)', '현장 용접 시 자기 아크 블로우로 용접 불량', '{"date": "2025-07-03", "severity": "low", "resolution": "접지 위치 변경 및 교류 용접으로 전환", "root_cause": "자기장 영향으로 아크 편향"}', 'manual', 0.87, true),
('d4000001-0000-0000-0000-000000000010', 'incident', '보호가스 오염 사고 (2025-09)', '아르곤 가스 실린더에 수분 혼입, 대량 기공 발생', '{"date": "2025-09-18", "severity": "medium", "resolution": "가스 공급업체 변경, 입고 검수 강화", "root_cause": "가스 실린더 내 수분 오염"}', 'manual', 0.89, true);

-- ===== DOCUMENTS =====
INSERT INTO ontology_nodes (id, node_type, title, description, metadata, source, confidence, verified) VALUES
('e5000001-0000-0000-0000-000000000001', 'document', 'ASME Section IX 용접 표준', 'ASME 보일러 압력용기 코드 Section IX - 용접 및 브레이징 자격', '{"file_path": "standards/asme-sec-ix.pdf", "file_type": "pdf", "page_count": 284}', 'manual', 1.0, true),
('e5000001-0000-0000-0000-000000000002', 'document', 'AWS D1.1 구조용접코드', 'AWS 구조용 강 용접 코드', '{"file_path": "standards/aws-d1.1.pdf", "file_type": "pdf", "page_count": 612}', 'manual', 1.0, true),
('e5000001-0000-0000-0000-000000000003', 'document', '사내 용접 매뉴얼 v4.2', '한림중공업 용접 작업 표준 매뉴얼', '{"file_path": "manuals/welding-manual-v4.2.pdf", "file_type": "pdf", "page_count": 156}', 'manual', 0.95, true),
('e5000001-0000-0000-0000-000000000004', 'document', '2024 Q1 사고보고서', '2024년 1분기 용접 관련 사고 종합 보고서', '{"file_path": "reports/incident-2024-q1.pdf", "file_type": "pdf", "page_count": 42}', 'manual', 0.90, true),
('e5000001-0000-0000-0000-000000000005', 'document', 'SUS 316L 자재 데이터시트', 'SUS 316L 스테인리스강 물성 데이터', '{"file_path": "datasheets/sus-316l.pdf", "file_type": "pdf", "page_count": 8}', 'manual', 1.0, true);

-- ===== EDGES (관계) =====
-- 사고 → 원인 개념 (CAUSES)
INSERT INTO ontology_edges (source_node_id, target_node_id, edge_type, label, confidence) VALUES
('d4000001-0000-0000-0000-000000000001', 'b2000001-0000-0000-0000-000000000003', 'causes', '층간 온도 미관리가 배관 파열 원인', 0.95),
('d4000001-0000-0000-0000-000000000002', 'b2000001-0000-0000-0000-000000000002', 'causes', '용접봉 건조 미흡으로 수소 취성 발생', 0.93),
('d4000001-0000-0000-0000-000000000003', 'b2000001-0000-0000-0000-000000000004', 'causes', '용접 순서 미준수로 잔류응력 불균일', 0.90),
('d4000001-0000-0000-0000-000000000003', 'b2000001-0000-0000-0000-000000000007', 'causes', '잔류응력으로 변형 발생', 0.88),
('d4000001-0000-0000-0000-000000000004', 'b2000001-0000-0000-0000-000000000008', 'causes', '보호가스 부족으로 기공 발생', 0.88),
('d4000001-0000-0000-0000-000000000004', 'b2000001-0000-0000-0000-000000000010', 'causes', '보호가스 유량 부족', 0.85),
('d4000001-0000-0000-0000-000000000006', 'b2000001-0000-0000-0000-000000000012', 'causes', '용접봉 오사용 원인: 라벨링 오류', 0.94),
('d4000001-0000-0000-0000-000000000008', 'b2000001-0000-0000-0000-000000000001', 'causes', '예열 부족으로 HAZ 경도 초과', 0.92),
('d4000001-0000-0000-0000-000000000008', 'b2000001-0000-0000-0000-000000000005', 'causes', '예열 온도 부족이 근본 원인', 0.91);

-- SOP ↔ 사고 교차 연결 (사고보고서-SOP 자동 교차 연결)
INSERT INTO ontology_edges (source_node_id, target_node_id, edge_type, label, confidence) VALUES
('c3000001-0000-0000-0000-000000000001', 'd4000001-0000-0000-0000-000000000001', 'derived_from', 'SOP-001 개정 근거: 3공장 배관 파열', 0.95),
('c3000001-0000-0000-0000-000000000003', 'd4000001-0000-0000-0000-000000000001', 'derived_from', 'SOP-003 제정 근거: 층간 온도 미관리 사고', 0.93),
('c3000001-0000-0000-0000-000000000008', 'd4000001-0000-0000-0000-000000000002', 'derived_from', 'SOP-008 강화 근거: 수소 균열 사고', 0.92),
('c3000001-0000-0000-0000-000000000008', 'd4000001-0000-0000-0000-000000000006', 'derived_from', 'SOP-008 라벨링 규정 추가: 용접봉 오사용', 0.94),
('c3000001-0000-0000-0000-000000000005', 'd4000001-0000-0000-0000-000000000007', 'derived_from', 'SOP-005 온도 관리 강화: PWHT 이탈 사고', 0.91);

-- 개념 → 선행 조건 (REQUIRES)
INSERT INTO ontology_edges (source_node_id, target_node_id, edge_type, label, confidence) VALUES
('b2000001-0000-0000-0000-000000000001', 'b2000001-0000-0000-0000-000000000005', 'requires', 'HAZ 경도 제어를 위해 예열 필수', 0.90),
('b2000001-0000-0000-0000-000000000006', 'b2000001-0000-0000-0000-000000000004', 'requires', 'PWHT는 잔류응력 제거를 위해 필수', 0.93),
('b2000001-0000-0000-0000-000000000009', 'b2000001-0000-0000-0000-000000000011', 'requires', '적절한 용입을 위해 아크 안정성 필요', 0.85),
('b2000001-0000-0000-0000-000000000008', 'b2000001-0000-0000-0000-000000000010', 'requires', '기공 방지를 위해 적정 보호가스 유량 필요', 0.88);

-- 전문가 → 절차 검증 (VALIDATES)
INSERT INTO ontology_edges (source_node_id, target_node_id, edge_type, label, confidence) VALUES
('a1000001-0000-0000-0000-000000000001', 'c3000001-0000-0000-0000-000000000001', 'validates', '김철수 마스터가 SOP-001 검증', 1.0),
('a1000001-0000-0000-0000-000000000002', 'c3000001-0000-0000-0000-000000000004', 'validates', '박영희 엔지니어가 NDT 프로토콜 검증', 1.0),
('a1000001-0000-0000-0000-000000000003', 'c3000001-0000-0000-0000-000000000006', 'validates', '이상민 검사관이 화기작업 허가 검증', 1.0),
('a1000001-0000-0000-0000-000000000004', 'b2000001-0000-0000-0000-000000000002', 'validates', '최정우 박사가 수소 취성 매커니즘 검증', 0.98),
('a1000001-0000-0000-0000-000000000005', 'c3000001-0000-0000-0000-000000000003', 'validates', '정민서 엔지니어가 층간 온도 절차 검증', 0.95);

-- 문서 → 개념 (DERIVED_FROM)
INSERT INTO ontology_edges (source_node_id, target_node_id, edge_type, label, confidence) VALUES
('b2000001-0000-0000-0000-000000000005', 'e5000001-0000-0000-0000-000000000001', 'derived_from', 'ASME Sec. IX에서 예열 온도 기준 도출', 0.95),
('b2000001-0000-0000-0000-000000000006', 'e5000001-0000-0000-0000-000000000001', 'derived_from', 'ASME 규격에서 PWHT 요건 도출', 0.95),
('b2000001-0000-0000-0000-000000000009', 'e5000001-0000-0000-0000-000000000002', 'derived_from', 'AWS D1.1에서 용입 기준 도출', 0.93),
('c3000001-0000-0000-0000-000000000001', 'e5000001-0000-0000-0000-000000000003', 'derived_from', '사내 매뉴얼에서 SOP-001 도출', 0.90);

-- 관련 관계 (RELATED_TO)
INSERT INTO ontology_edges (source_node_id, target_node_id, edge_type, label, confidence) VALUES
('b2000001-0000-0000-0000-000000000002', 'b2000001-0000-0000-0000-000000000012', 'related_to', '용접봉 선정이 수소 취성에 영향', 0.88),
('b2000001-0000-0000-0000-000000000007', 'b2000001-0000-0000-0000-000000000004', 'related_to', '변형과 잔류응력 상관관계', 0.90),
('b2000001-0000-0000-0000-000000000013', 'b2000001-0000-0000-0000-000000000009', 'related_to', '비드 형상과 용입 깊이 연관', 0.85);

-- ===== QUALITY METRICS (30일치) =====
INSERT INTO quality_metrics_daily (metric_date, knowledge_coverage, expert_validation_rate, hallucination_rate, feedback_conversion_rate, total_questions, total_positive_feedback, total_negative_feedback, total_nodes, total_verified_nodes)
SELECT
  (CURRENT_DATE - (30 - n) * INTERVAL '1 day')::date,
  0.20 + (n * 0.015),  -- 20% → 65%
  0.50 + (n * 0.01),    -- 50% → 80%
  GREATEST(0.05 - (n * 0.0015), 0.005),  -- 5% → 0.5%
  0.25 + (n * 0.008),   -- 25% → 49%
  5 + (n * 2),
  3 + n,
  1 + (n / 5),
  30 + (n * 2),
  15 + n
FROM generate_series(0, 30) AS n;
