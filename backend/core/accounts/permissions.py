from rest_framework.permissions import IsAuthenticated


class IsVerifiedStudent(IsAuthenticated):
    message = 'A verified, active student account is required.'

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.can_use_student_api
