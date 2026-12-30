import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import Swal from 'sweetalert2';
import { LpujournalbookService } from 'src/app/_services/lpujournalbook.service';

@Component({
  selector: 'app-UserEditorRemarks',
  templateUrl: './editor-reviewers-remarks.component.html',
  standalone: false,
  styleUrls: ['./editor-reviewers-remarks.component.scss'],
})
export class UserEditorRemarksComponent implements OnInit {
  readonly SERVER_URL = 'https://files.lpu.in/umsweb/Journal/';

  BookId: any;
  JournalTitle: any = '';
  name: any;
  userId: any;
  userRole: any;
  candidateName: any;
  departmentName: any;
  isLoginFailed: boolean = false;
  Reason: any;

  ReviewerRemarksData: any[] = [];
  filteredReviewerRemarksData: any[] = [];
  paginatedReviewerRemarks: any[] = [];
  currentPageReviewerRemarks: number = 1;
  pageSizeReviewerRemarks: number = 10;
  totalPagesReviewerRemarks: number = 1;
  searchText: string = '';

  displayedReviewerRemarksColumnHeaders: { [key: string]: string } = {
    reviewerTerm: 'Term Reviewed',
    overallRating: 'Overall Rating',
    commentsForAuthor: 'Comments for Author',
    commentsforEditor: 'Comments for Editor',
    transferResponse: 'Transfer Response',
    newSubjectRating: 'Subject Rating',
    manuscriptRating: 'Manuscript Rating',
    manuscriptOrganisedRating: 'Manuscript Organised Rating',
    journalId: 'Action',
    approvalStatus: 'Status',
    fileUrl: 'Manuscript File',
  };

  ReviewerRemarksdisplayedColumns: string[] = [
    'reviewerTerm',
    'overallRating',
    'commentsForAuthor',
    'commentsforEditor',
    'transferResponse',
    'newSubjectRating',
    'manuscriptRating',
    'manuscriptOrganisedRating',
    'journalId',
    'approvalStatus',
    'fileUrl',
  ];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private cookieService: CookieService,
    private journalWebApiService: LpujournalbookService,
  ) {}

  ngOnInit(): void {
    const bookId = (this.BookId = this.route.snapshot.params['Id']);
    const name = (this.name = this.route.snapshot.params['name']);
    this.checkUserLogin();

    if (bookId && !this.isLoginFailed) {
      this.JournalTitle = (name || '').replace(/-/g, ' ');
      this.GetallReviewsData(this.BookId);
    } else {
      this.LoginFalied();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  VisitUrl(Id: any, name: any, Sufix: any) {
    this.router.navigateByUrl(Id + '/' + name + '/' + Sufix);
  }

  LoginFalied() {
    this.VisitUrl(this.BookId, this.name, 'ExternalLogin');
  }

  checkUserLogin() {
    const GetCookieData = this.cookieService.get('authData');
    if (GetCookieData) {
      try {
        const retrievedCookies = JSON.parse(GetCookieData);
        this.userRole = retrievedCookies.UserRole?.length > 0 ? retrievedCookies.UserRole : '1';
        this.userId = retrievedCookies.EmailId;
        this.departmentName = retrievedCookies.DepartmentName;
        this.candidateName = retrievedCookies.CandidateName;
        this.isLoginFailed = false;
      } catch {
        this.isLoginFailed = true;
      }
    } else {
      this.isLoginFailed = true;
      this.LoginFalied();
    }
  }

  GetallReviewsData(journalId: any) {
    this.journalWebApiService.GetAllReviewersRemarkss(journalId).subscribe({
      next: (dataXY: any) => {
        this.ReviewerRemarksData = dataXY.item1 || [];
        this.filteredReviewerRemarksData = [...this.ReviewerRemarksData];
        this.currentPageReviewerRemarks = 1;
        this.calculateTotalPagesReviewerRemarks();
        this.updatePaginatedDataReviewerRemarks();
      },
      error: (error: any) => {
        console.error('Error fetching reviewer remarks', error);
      },
    });
  }

  applySearch() {
    const search = this.searchText.toLowerCase();
    this.filteredReviewerRemarksData = this.ReviewerRemarksData.filter((row) =>
      Object.values(row).some((val) => val?.toString().toLowerCase().includes(search)),
    );
    this.currentPageReviewerRemarks = 1;
    this.calculateTotalPagesReviewerRemarks();
    this.updatePaginatedDataReviewerRemarks();
  }

  calculateTotalPagesReviewerRemarks() {
    this.totalPagesReviewerRemarks =
      Math.ceil(this.filteredReviewerRemarksData.length / this.pageSizeReviewerRemarks) || 1;
  }

  updatePaginatedDataReviewerRemarks() {
    const startIndex = (this.currentPageReviewerRemarks - 1) * this.pageSizeReviewerRemarks;
    this.paginatedReviewerRemarks = this.filteredReviewerRemarksData.slice(
      startIndex,
      startIndex + this.pageSizeReviewerRemarks,
    );
  }

  nextPageReviewerRemarks() {
    if (this.currentPageReviewerRemarks < this.totalPagesReviewerRemarks) {
      this.currentPageReviewerRemarks++;
      this.updatePaginatedDataReviewerRemarks();
    }
  }

  previousPageReviewerRemarks() {
    if (this.currentPageReviewerRemarks > 1) {
      this.currentPageReviewerRemarks--;
      this.updatePaginatedDataReviewerRemarks();
    }
  }

  onSelectFileEditorX(fileUrl: string): void {
    if (fileUrl) {
      window.open(this.SERVER_URL + fileUrl, '_blank');
    }
  }

  ChangeApproveStatus(rowData: any) {
    const formData = new FormData();
    formData.append('Id', rowData.manuscriptId);
    formData.append('Action', 'Approve');

    Swal.fire({
      title: 'Are you sure you want to change the status?',
      text: 'Kindly confirm if the document is valid!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, accept current changes!',
      cancelButtonText: 'No, do not change it',
    }).then((result: any) => {
      if (result.value) {
        this.handleStatusChange(formData, 'Approve');
      } else {
        this.showCancelledSwal();
      }
    });
  }

  DisapproveStatus(rowData: any) {
    Swal.fire({
      title: 'Reason for Disapproval',
      input: 'text',
      showCancelButton: true,
    }).then((result) => {
      if (result.value) {
        this.Reason = result.value;
        const formData = new FormData();
        formData.append('Id', rowData.manuscriptId);
        formData.append('DisapprovalReason', this.Reason);
        formData.append('Action', 'Disapprove');
        this.handleStatusChange(formData, 'Disapprove');
      } else {
        this.showCancelledSwal();
      }
    });
  }

  private handleStatusChange(formData: FormData, action: string) {
    this.journalWebApiService.ApproveDocument(formData).subscribe((data: any) => {
      if (action === 'Approve' && data.responseData === 'Cancel') {
        Swal.fire('No Change!', ' ', 'error');
      } else {
        Swal.fire('Approved/Disapproved successfully!', '', 'success').then(() => {
          this.GetallReviewsData(this.BookId);
        });
      }
    });
  }

  private showCancelledSwal() {
    Swal.fire('Cancelled', ' ', 'error');
  }
}

