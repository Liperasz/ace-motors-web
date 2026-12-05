export interface Page<T> {
  content: T[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}

export interface ApiError {
  userMessage: string;
  developerMessage?: string;
  // chave estável do erro, para o frontend distinguir casos com o mesmo status
  code?: string;
}
