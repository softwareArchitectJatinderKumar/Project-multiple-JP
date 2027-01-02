import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { finalize } from 'rxjs';
import swal from 'sweetalert2';
import { AuthService } from 'src/app/_services/auth.service';
import { LoginLockoutService } from 'src/app/_services/login-lockout.service';
import { LoginSessionService } from 'src/app/_services/login-session.service';
import { LpujournalbookService } from 'src/app/_services/lpujournalbook.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-login-page',
  templateUrl: './externalUser-login.component.html',
  styleUrls: ['./externalUser-login.component.scss'],
  standalone: false
})
export class ExternalUserLoginComponent implements OnInit, OnDestroy {
  private readonly minLoadingDurationMs = 1500;

  formdata: FormGroup;
  submitted = false;
  isLoading = false;
  loadingIndicator = false;
  showPassword = false;
  showNoDataFoundMessage = false;
  isLoginFailed = false;
  isAccountLockedError = false;
  isPageLocked = false;
  lockoutRemaining = '';
  private lockoutTimer: ReturnType<typeof setInterval> | null = null;
  errorMessage = '';

  BookId = '';
  name = '';
  JournalTitle = '';

  UserData: any;
  CandidateName = '';
  EmployeeName = '';
  AccessToken = '';
  Department = '';
  DepartmentName = '';
  Designation = '';
  Email = '';
  EmailId = '';
  MobileNo = '';
  UserRole = '';
  SupervisorName = '';
  ProofNumber = '';
  ProofName = '';
  SecretKey = '';
  Message = '';

  constructor(
    private authSession: LoginSessionService,
    private authService: AuthService,
    private storageService: StorageService,
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private cookieService: CookieService,
    private lpuWebServices: LpujournalbookService,
    private lockoutService: LoginLockoutService
  ) {
    this.formdata = this.fb.group({
      Email: ['', [Validators.required, Validators.email]],
      Password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit(): void {
    this.errorMessage = '';
    this.isAccountLockedError = false;
    this.cookieService.delete('authData');
    this.authSession.clearSession();
    this.storageService.clean();

    this.BookId = this.route.snapshot.params['Id'] ?? '';
    this.name = this.route.snapshot.params['name'] ?? '';
    this.JournalTitle = this.name.replace(/-/g, ' ');
    this.syncLockoutState();
  }

  ngOnDestroy(): void {
    this.clearLockoutTimer();
  }

  private clearLockoutTimer(): void {
    if (this.lockoutTimer) {
      clearInterval(this.lockoutTimer);
      this.lockoutTimer = null;
    }
  }

  private syncLockoutState(): void {
    if (this.lockoutService.isLocked()) {
      this.isPageLocked = true;
      this.lockoutRemaining = this.lockoutService.getRemainingFormatted();
      this.formdata.disable({ emitEvent: false });

      if (!this.lockoutTimer) {
        this.lockoutTimer = setInterval(() => {
          if (this.lockoutService.isLocked()) {
            this.lockoutRemaining = this.lockoutService.getRemainingFormatted();
          } else {
            this.clearLockoutTimer();
            this.isPageLocked = false;
            this.lockoutRemaining = '';
            this.errorMessage = '';
            this.isAccountLockedError = false;
            this.formdata.enable({ emitEvent: false });
          }
        }, 1000);
      }
    } else {
      this.clearLockoutTimer();
      this.isPageLocked = false;
      this.lockoutRemaining = '';
      if (this.formdata.disabled) {
        this.formdata.enable({ emitEvent: false });
      }
    }
  }

  private showPageLockedAlert(): void {
    const message = this.lockoutService.getLockoutMessage();
    this.isAccountLockedError = true;
    this.errorMessage = message;
    swal.fire({
      title: 'Login Temporarily Locked',
      text: message,
      icon: 'error',
      confirmButtonText: 'OK'
    });
  }

  get email(): AbstractControl | null {
    return this.formdata.get('Email');
  }

  get password(): AbstractControl | null {
    return this.formdata.get('Password');
  }

  OnSubmit(): void {
    if (this.lockoutService.isLocked()) {
      this.syncLockoutState();
      this.showPageLockedAlert();
      return;
    }

    this.submitted = true;
    this.errorMessage = '';
    this.isAccountLockedError = false;

    if (this.formdata.invalid) {
      this.formdata.markAllAsTouched();
      return;
    }

    const emailValue = (this.email?.value ?? '').trim();
    const passwordValue = this.password?.value ?? '';
    this.AuthoriseUserNewWay(emailValue, passwordValue);
  }

  VisitUrl(id: string, name: string, suffix: string): void {
    this.router.navigateByUrl(`/${id}/${name}/${suffix}`);
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  AuthoriseUserNewWay(email: string, password: string): void {
    this.isLoading = true;
    this.showNoDataFoundMessage = false;
    this.isLoginFailed = false;
    this.isAccountLockedError = false;
    this.errorMessage = '';

    const startTime = Date.now();
    let loginError: string | null = null;
    let isLocked = false;

    const fd = new FormData();
    fd.append('Email', email);
    fd.append('PasswordText', password);
    fd.append('JournalId', this.BookId);

    this.lpuWebServices
      .AuthoriseUserDetails(fd)
      .pipe(
        finalize(() => {
          const elapsed = Date.now() - startTime;
          const remaining = Math.max(this.minLoadingDurationMs - elapsed, 0);

          setTimeout(() => {
            this.isLoading = false;
            if (loginError) {
              this.handleLoginFailure(loginError, isLocked);
            }
          }, remaining);
        })
      )
      .subscribe({
        next: (response) => {
          const userDetails = response?.item1;
          if (!Array.isArray(userDetails) || userDetails.length === 0) {
            loginError = 'Invalid User Details.';
            return;
          }

          const user = userDetails[0];
          this.Email = user?.email ?? '';
          this.Message = user?.message ?? '';

          if (this.isAccountLockedResponse(user)) {
            isLocked = true;
            loginError =
              user?.message ||
              'Your account is locked. Please contact the administrator.';
            return;
          }

          if (user?.userId > 0) {
            this.CreateToken(this.Email, response);
          } else {
            loginError = user?.message || 'Invalid User Details.';
          }
        },
        error: () => {
          loginError = 'Unauthorised Access.';
        }
      });
  }

  private isAccountLockedResponse(user: any): boolean {
    const message = String(user?.message ?? '').toLowerCase();
    return user?.isActive === false || message.includes('locked');
  }

  private handleLoginFailure(message: string, isAccountLocked = false): void {
    const lockoutResult = this.lockoutService.recordFailure();
    this.showNoDataFoundMessage = true;
    this.isLoginFailed = true;
    this.password?.reset();

    if (lockoutResult.isLocked) {
      this.syncLockoutState();
      this.showPageLockedAlert();
      return;
    }

    this.isAccountLockedError = isAccountLocked;
    this.errorMessage = message;

    swal.fire({
      title: isAccountLocked ? 'Account Locked' : this.errorMessage,
      text: isAccountLocked
        ? message
        : 'Check if you have selected the same Journal!',
      icon: isAccountLocked ? 'error' : 'warning',
      confirmButtonText: 'OK'
    });
  }

  CreateToken(encryptedEmail: string, response: any): void {
    this.authService.LoginJournalAccessTemp(encryptedEmail).subscribe({
      next: (data) => {
        this.storageService.saveUser(data);
        this.SetUserData(response);
      },
      error: () => {
        this.loadingIndicator = false;
        this.handleLoginFailure('Unable to create session. Please try again.');
      }
    });
  }

  SetUserData(response: any): void {
    this.loadingIndicator = true;
    const user = response?.item1?.[0];

    if (!user) {
      this.loadingIndicator = false;
      this.handleLoginFailure('Invalid User Details.');
      return;
    }

    this.UserData = response.item1;
    this.CandidateName = this.EmployeeName = user.candidateName ?? '';
    this.AccessToken = user.email ?? '';
    this.Department = user.department ?? '';
    this.DepartmentName = user.departmentName ?? '';
    this.Designation = user.designation ?? '';
    this.EmailId = user.emailId ?? '';
    this.MobileNo = user.mobileNumber ?? '';
    this.UserRole = user.userRole ?? '';
    this.SupervisorName = user.supervisorName ?? '';
    this.ProofNumber = user.idProofNumber ? btoa(user.idProofNumber) : '';
    this.ProofName = user.idProofType ?? '';
    this.SecretKey = user.passwordText ? btoa(user.passwordText) : '';

    this.showNoDataFoundMessage = false;
    this.isLoginFailed = false;
    this.isAccountLockedError = false;

    const userCookiesData = {
      CandidateName: this.CandidateName,
      AccessToken: this.AccessToken,
      Department: this.Department,
      DepartmentName: this.DepartmentName,
      Designation: this.Designation,
      EmailId: this.EmailId,
      MobileNo: this.MobileNo,
      UserRole: this.UserRole,
      SupervisorName: this.SupervisorName,
      ProofNumber: this.ProofNumber,
      ProofName: this.ProofName
    };

    this.cookieService.set('authData', JSON.stringify(userCookiesData));
    this.lockoutService.reset();
    this.authSession.addToSession(this.UserData);
    this.formdata.reset();
    this.loadingIndicator = false;

    const isPasswordUpdated = user.isPasswordUpdated === true;
    const targetRoute = isPasswordUpdated ? 'SubmitManuScript' : 'SecurityIssue';
    this.VisitUrl(this.BookId, this.name, targetRoute);
  }
}
