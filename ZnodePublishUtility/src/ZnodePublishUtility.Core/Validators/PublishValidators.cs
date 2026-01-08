using FluentValidation;
using ZnodePublishUtility.Core.DTOs;

namespace ZnodePublishUtility.Core.Validators;

/// <summary>
/// Validator for publish requests
/// </summary>
public class PublishRequestValidator : AbstractValidator<PublishRequest>
{
    public PublishRequestValidator()
    {
        RuleFor(x => x.PublishType)
            .IsInEnum()
            .WithMessage("Invalid publish type");

        RuleFor(x => x.TargetId)
            .GreaterThan(0)
            .WithMessage("Target ID must be greater than 0");

        RuleFor(x => x.InitiatedBy)
            .MaximumLength(100)
            .When(x => !string.IsNullOrEmpty(x.InitiatedBy))
            .WithMessage("InitiatedBy must be 100 characters or less");
    }
}

/// <summary>
/// Validator for publish history filter
/// </summary>
public class PublishHistoryFilterValidator : AbstractValidator<PublishHistoryFilter>
{
    public PublishHistoryFilterValidator()
    {
        RuleFor(x => x.PageNumber)
            .GreaterThan(0)
            .WithMessage("Page number must be greater than 0");

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100)
            .WithMessage("Page size must be between 1 and 100");

        RuleFor(x => x.FromDate)
            .LessThanOrEqualTo(x => x.ToDate)
            .When(x => x.FromDate.HasValue && x.ToDate.HasValue)
            .WithMessage("From date must be before or equal to To date");

        RuleFor(x => x.SearchTerm)
            .MaximumLength(200)
            .When(x => !string.IsNullOrEmpty(x.SearchTerm))
            .WithMessage("Search term must be 200 characters or less");

        RuleFor(x => x.SortBy)
            .Must(x => new[] { "StartTime", "EndTime", "TargetName", "Status", "Duration" }.Contains(x))
            .WithMessage("Invalid sort field");
    }
}
