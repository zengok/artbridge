import { Response } from 'express';

interface StandardResponse {
  success: boolean;
  data?: any;
  error?: string;
  message?: string;
}

export const sendResponse = (
  res: Response,
  statusCode: number,
  success: boolean,
  data?: any,
  message?: string,
  error?: string
) => {
  const payload: StandardResponse = { success };

  if (data !== undefined) payload.data = data;
  if (message) payload.message = message;
  if (error) payload.error = error;

  return res.status(statusCode).json(payload);
};
