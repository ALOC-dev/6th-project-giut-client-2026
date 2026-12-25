// 학과 선택에 쓰는 모양. 목록은 서버(GET /api/departments)에서 단과대별로 묶여서 와요
export type Department = {
  code: string;
  name: string;
};

export type College = {
  name: string;
  departments: Department[];
};
