import { type ArgumentsHost, BadRequestException, HttpStatus } from '@nestjs/common';
import { type ApiErrorEnvelope, GlobalHttpExceptionFilter } from './http-exception.filter';

describe('GlobalHttpExceptionFilter', () => {
  it('formats HttpException into the standard error envelope', () => {
    const jsonMock = jest.fn<void, [ApiErrorEnvelope]>();
    const statusMock = jest.fn().mockReturnValue({ json: jsonMock });

    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status: statusMock }),
        getRequest: () => ({ url: '/v1/health', method: 'GET', requestId: 'req-123' }),
      }),
    } as unknown as ArgumentsHost;

    const filter = new GlobalHttpExceptionFilter();
    filter.catch(new BadRequestException(['field must not be empty']), host);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    const payload = jsonMock.mock.calls[0]?.[0];
    expect(payload).toBeDefined();
    expect(payload?.success).toBe(false);
    expect(payload?.error.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(payload?.error.message).toBe('Validation failed');
    expect(payload?.error.details).toEqual(['field must not be empty']);
    expect(payload?.meta.path).toBe('/v1/health');
    expect(payload?.meta.requestId).toBe('req-123');
  });
});
