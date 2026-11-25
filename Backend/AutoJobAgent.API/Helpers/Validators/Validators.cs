using AutoJobAgent.Application.DTOs.Application;
using AutoJobAgent.Application.DTOs.Auth;
using AutoJobAgent.Application.DTOs.Profile;
using FluentValidation;

namespace AutoJobAgent.Application.Validators;

public class RegisterRequestValidator : AbstractValidator<RegisterRequest>
{
    public RegisterRequestValidator()
    {
        RuleFor(x => x.FULL_NAME).NotEmpty().MaximumLength(100);
        RuleFor(x => x.EMAIL).NotEmpty().EmailAddress();
        RuleFor(x => x.PASSWORD).NotEmpty().MinimumLength(6);
        RuleFor(x => x.TOTAL_EXPERIENCE_YEARS).GreaterThanOrEqualTo(0);
        RuleFor(x => x.NOTICE_PERIOD_DAYS).GreaterThanOrEqualTo(0);
        RuleFor(x => x.EXPECTED_SALARY).GreaterThanOrEqualTo(0);
    }
}

public class LoginRequestValidator : AbstractValidator<LoginRequest>
{
    public LoginRequestValidator()
    {
        RuleFor(x => x.EMAIL).NotEmpty().EmailAddress();
        RuleFor(x => x.PASSWORD).NotEmpty();
    }
}

public class UpdateUserProfileRequestValidator : AbstractValidator<UpdateUserProfileRequest>
{
    public UpdateUserProfileRequestValidator()
    {
        RuleFor(x => x.TOTAL_EXPERIENCE_YEARS).GreaterThanOrEqualTo(0);
        RuleFor(x => x.NOTICE_PERIOD_DAYS).GreaterThanOrEqualTo(0);
        RuleFor(x => x.EXPECTED_SALARY).GreaterThanOrEqualTo(0);
    }
}

public class CreateApplicationRequestValidator : AbstractValidator<CreateApplicationRequest>
{
    public CreateApplicationRequestValidator()
    {
        RuleFor(x => x.JOB_ID).NotEmpty();
    }
}
