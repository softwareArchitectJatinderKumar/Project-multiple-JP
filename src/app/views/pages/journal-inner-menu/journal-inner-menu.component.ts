import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { LoginSessionService } from 'src/app/_services/login-session.service';
import { LpujournalbookService } from 'src/app/_services/lpujournalbook.service';
import { StorageService } from 'src/app/_services/storage.service';

@Component({
  selector: 'app-journal-inner-menu',
  templateUrl: './journal-inner-menu.component.html',
  standalone: false,
  styleUrls: ['./journal-inner-menu.component.scss'],
})
export class JournalInnerMenuComponent implements OnInit {
  isDisabled = true;
  BookId: any;
  name: any;
  UserRole: any;
  user_Email: any;
  supervisorName: any;
  departmentName: any;
  candidateName: any;
  LoginStatus: boolean = false;

  // Dynamic role flags (Author '1' is always default for every logged-in user)
  userRolesList: string[] = [];
  hasAuthorRole: boolean = false;
  hasEditorRole: boolean = false;
  hasReviewerRole: boolean = false;
  hasPublisherRole: boolean = false;

  constructor(
    private journalWebApiService: LpujournalbookService,
    private AuthSession: LoginSessionService,
    private StoragesServices: StorageService,
    private router: Router,
    private route: ActivatedRoute,
    private cookieService: CookieService,
  ) {
    this.router.onSameUrlNavigation = 'ignore';
  }

  VisitUrls(event: Event, Id: any, name: any, Sufix: any) {
    event.preventDefault();
    this.router.navigateByUrl(Id + '/' + name + '/' + Sufix);
  }

  VisitUrl(Id: any, name: any, Sufix: any) {
    this.router.navigateByUrl(Id + '/' + name + '/' + Sufix);
  }

  VisitRootUrl(path: string) {
    this.router.navigateByUrl(path);
  }

  navigateToIssues(event: MouseEvent, bookId: string, name: string): void {
    event.preventDefault();
    this.router.navigate(['/your-route', { bookId, name, action: 'GetIssues' }]);
  }

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  ngOnInit(): void {
    const BookId = this.route.snapshot.params['Id'];
    const name = this.route.snapshot.params['name'];
    this.GetAllIssues(BookId);
    this.BookId = BookId;
    this.name = name;
    this.LoginStatus = this.checkUserLogin();

    if (this.LoginStatus) {
      this.loadUserRolesFromCookie();
      if (this.user_Email) {
        this.fetchUserRolesFromApi(this.user_Email);
      }
    }
  }

  checkUserLogin() {
    const GetCookieData = this.cookieService.get('authData');
    const status = this.StoragesServices.isLoggedIn();
    return Boolean(GetCookieData && status == true);
  }

  private loadUserRolesFromCookie(): void {
    const GetCookieData = this.cookieService.get('authData');
    if (!GetCookieData) return;
    try {
      const parsed = JSON.parse(GetCookieData);
      this.user_Email = parsed.EmailId;
      this.UserRole = parsed.UserRole;
      this.supervisorName = parsed.SupervisorName;
      this.departmentName = parsed.DepartmentName;
      this.candidateName = parsed.CandidateName;
      this.applyRoleFlags(parsed.UserRole);
    } catch {
      this.applyRoleFlags('1');
    }
  }

  private fetchUserRolesFromApi(emailId: string): void {
    this.journalWebApiService.GetUserRolesforUser(emailId).subscribe({
      next: (response) => {
        const apiRoleStr = response?.item1?.[0]?.userRole;
        if (apiRoleStr !== undefined && apiRoleStr !== null) {
          this.UserRole = apiRoleStr;
          this.applyRoleFlags(apiRoleStr);
        }
      },
      error: () => {
        // Keep cookie-derived role flags on error; Author remains default
        this.applyRoleFlags(this.UserRole);
      },
    });
  }

  private applyRoleFlags(roleString: any): void {
    const raw = roleString !== undefined && roleString !== null ? String(roleString) : '';
    const parsedRoles = raw
      .split(',')
      .map((r) => r.trim())
      .filter((r) => r.length > 0);

    // Author ('1') is always the default role for every logged-in user
    if (!parsedRoles.includes('1')) {
      parsedRoles.push('1');
    }

    this.userRolesList = [...new Set(parsedRoles)];
    this.hasAuthorRole = this.userRolesList.includes('1');
    this.hasEditorRole = this.userRolesList.includes('0');
    this.hasReviewerRole = this.userRolesList.includes('2');
    this.hasPublisherRole = this.userRolesList.includes('3');
  }

  Logout() {
    this.cookieService.delete('authData');
    this.cookieService.delete('BookData');
    this.cookieService.deleteAll();
    sessionStorage.clear();
    localStorage.clear();

    this.AuthSession.clearSession();
    this.StoragesServices.clean();

    this.UserRole = null;
    this.user_Email = null;
    this.supervisorName = null;
    this.departmentName = null;
    this.candidateName = null;
    this.LoginStatus = false;
    this.userRolesList = [];
    this.hasAuthorRole = false;
    this.hasEditorRole = false;
    this.hasReviewerRole = false;
    this.hasPublisherRole = false;

    this.router.navigateByUrl('Home').then(() => {
      setTimeout(() => {
        location.reload();
      }, 500);
    });
  }

  JournalIssues: any[] = [];
  activeAccordionId: string | null = null;
  GetAllIssues(JournalId: any) {
    this.journalWebApiService.GetJournalIssues(JournalId).subscribe({
      next: (dataX: any) => {
        this.JournalIssues = dataX.item1 || [];
        if (this.JournalIssues.length > 0) {
          this.activeAccordionId = `year-0`;
        }
        this.groupIssuesByYear(this.JournalIssues);
      },
      error: (error: any) => {
        console.error('Error fetching journal issues', error);
      },
    });
  }

  groupedIssuesByYear: { year: string; issues: any[][] }[] = [];

  parseNumber(val: any): number {
    if (val === null || val === undefined) return 0;
    if (typeof val === 'number') return val;
    const str = String(val).trim();
    const num = Number(str);
    if (!isNaN(num)) return num;
    const matches = str.match(/\d+(\.\d+)?/);
    return matches ? parseFloat(matches[0]) : 0;
  }

  groupIssuesByYear(issues: any[]) {
    const grouped: { [key: string]: any[] } = {};
    for (const issue of issues) {
      const year = issue.publishDate ? new Date(issue.publishDate).getFullYear().toString() : 'N/A';
      if (!grouped[year]) {
        grouped[year] = [];
      }
      grouped[year].push(issue);
    }

    this.groupedIssuesByYear = Object.entries(grouped)
      .sort(([yearA], [yearB]) => Number(yearB) - Number(yearA))
      .map(([year, issueList]) => {
        const sortedIssues = issueList.sort((a, b) => {
          const volA = this.parseNumber(a.volume);
          const volB = this.parseNumber(b.volume);
          if (volB !== volA) return volB - volA;

          const issueNumA = this.parseNumber(a.issueNumber);
          const issueNumB = this.parseNumber(b.issueNumber);
          if (issueNumB !== issueNumA) return issueNumB - issueNumA;

          const dateA = a.publishDate ? new Date(a.publishDate).getTime() : 0;
          const dateB = b.publishDate ? new Date(b.publishDate).getTime() : 0;
          return dateB - dateA;
        });

        return {
          year,
          issues: this.chunkArray(sortedIssues, 2),
        };
      });
  }

  chunkArray(arr: any[], chunkSize: number): any[][] {
    const result: any[][] = [];
    for (let i = 0; i < arr.length; i += chunkSize) {
      result.push(arr.slice(i, i + chunkSize));
    }
    return result;
  }
}
