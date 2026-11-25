using System.Net;
using System.Text.Json;
using AutoJobAgent.Application.Common;

namespace AutoJobAgent.API.Middleware;

public class GlobalExceptionHandlerMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionHandlerMiddleware> _logger;

    public GlobalExceptionHandlerMiddleware(RequestDelegate next, ILogger<GlobalExceptionHandlerMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception encountered: {Message}", ex.Message);
            await HandleExceptionAsync(context, ex);
        }
    }

    private static Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        context.Response.ContentType = "application/json";

        var (statusCode, message, errors) = exception switch
        {
            CustomExceptions.NotFoundException nfe => ((int)HttpStatusCode.NotFound, nfe.Message, new List<string> { nfe.Message }),
            CustomExceptions.ValidationException ve => ((int)HttpStatusCode.BadRequest, ve.Message, ve.Errors),
            CustomExceptions.UnauthorizedException ue => ((int)HttpStatusCode.Unauthorized, ue.Message, new List<string> { ue.Message }),
            CustomExceptions.BadRequestException bre => ((int)HttpStatusCode.BadRequest, bre.Message, new List<string> { bre.Message }),
            _ => ((int)HttpStatusCode.InternalServerError, "An unexpected internal server error occurred.", new List<string> { exception.Message })
        };

        context.Response.StatusCode = statusCode;
        var response = ApiResponse<object>.FailureResponse(message, errors, statusCode);
        var json = JsonSerializer.Serialize(response);

        return context.Response.WriteAsync(json);
    }
}
