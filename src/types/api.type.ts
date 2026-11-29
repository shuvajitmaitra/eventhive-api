export interface SuccessResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T;
}
