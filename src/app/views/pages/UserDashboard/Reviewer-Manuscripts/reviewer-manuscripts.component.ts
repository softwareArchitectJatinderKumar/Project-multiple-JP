declare var bootstrap: any;
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import Swal from 'sweetalert2';
import { LpujournalbookService } from 'src/app/_services/lpujournalbook.service';

@Component({
  selector: 'app-UserReviewerManuscripts',
  templateUrl: './reviewer-manuscripts.component.html',
  standalone: false,
  styleUrls: ['./reviewer-manuscripts.component.scss'],
})
export class UserReviewerManuscriptsComponent implements OnInit {
  readonly SERVER_URL = 'https://files.lpu.in/umsweb/Journal/';

  BookId: any;
  JournalId: any;
  JournalTitle: any = '';
  name: any;
  userId: any;
  userRole: any;
  candidateName: any;
  departmentName: any;
  isLoginFailed: boolean = false;

  ReviewerData: any[] = [];
  paginatedReviewerData: any[] = [];
  currentPageReviewer: number = 1;
  pageSizeReviewer: number = 10;
  totalPagesReviewer: number = 1;

  ReviewerdisplayedColumns: string[] = [
    'journalTitle',
    'editorInChief',
    'submissionType',
    'fileUrl',
    'journalId',
  ];

  ReviewercolumnHeaders: { [key: string]: string } = {
    journalTitle: 'Journal Title',
    editorInChief: 'Author Name',
    submissionType: 'Submitted Script',
    fileUrl: 'Document',
    journalId: 'Action',
  };

  ManuscriptMasterId: any;
  reviewForm = {
    recommendation: '',
    rating: 0,
    commentsToEditor: '',
    commentsToAuthor: '',
    transferAuthorization: '',
    approvalAction: '',
    questions: [
      {
        text: 'The subject addressed in this article is worthy of investigation',
        options: ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'],
        answer: '',
      },
      {
        text: 'The information presented is new',
        options: ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'],
        answer: '',
      },
      {
        text: 'The conclusions are supported by the data',
        options: ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'],
        answer: '',
      },
      {
        text: 'The manuscript is appropriate for the journal',
        options: ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'],
        answer: '',
      },
      {
        text: 'Organization of the manuscript is appropriate',
        options: ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'],
        answer: '',
      },
      {
        text: 'Figures, tables, and supplementary data are appropriate',
        options: ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'],
        answer: '',
      },
    ],
  };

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
      this.JournalId = bookId;
      this.JournalTitle = (name || '').replace(/-/g, ' ');
      this.showReviewerData(this.userId);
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

  showReviewerData(Emailid: any) {
    this.journalWebApiService.GetMenuScriptForReviewers(Emailid).subscribe({
      next: (dataX: any) => {
        this.ReviewerData = dataX.item1 || [];
        if (this.ReviewerData.length > 0) {
          this.calculateTotalPagesReviewer();
          this.updatePaginatedDataReviewer();
        }
      },
      error: (error: any) => {
        console.error('Error fetching reviewer manuscripts', error);
      },
    });
  }

  calculateTotalPagesReviewer() {
    this.totalPagesReviewer = Math.ceil(this.ReviewerData.length / this.pageSizeReviewer) || 1;
  }

  updatePaginatedDataReviewer() {
    const startIndex = (this.currentPageReviewer - 1) * this.pageSizeReviewer;
    this.paginatedReviewerData = this.ReviewerData.slice(startIndex, startIndex + this.pageSizeReviewer);
  }

  nextPageReviewer() {
    if (this.currentPageReviewer < this.totalPagesReviewer) {
      this.currentPageReviewer++;
      this.updatePaginatedDataReviewer();
    }
  }

  previousPageReviewer() {
    if (this.currentPageReviewer > 1) {
      this.currentPageReviewer--;
      this.updatePaginatedDataReviewer();
    }
  }

  onSelectFileX(fileUrl: any) {
    if (fileUrl) {
      window.open(this.SERVER_URL + fileUrl, '_blank');
    }
  }

  onTakeAction2(rowData: any) {
    this.ManuscriptMasterId = rowData?.['id'];
  }

  submitReviewerForm() {
    const formData = new FormData();
    formData.append('journalId', this.JournalId);
    formData.append('emailId', this.userId);
    formData.append('reviewerTerm', this.reviewForm.recommendation);
    formData.append('overallRating', this.reviewForm.rating.toString());
    formData.append('transferResponse', this.reviewForm.transferAuthorization);
    formData.append('commentsforEditor', this.reviewForm.commentsToEditor);
    formData.append('commentsForAuthor', this.reviewForm.commentsToAuthor);
    formData.append('approvalAction', this.reviewForm.approvalAction);
    formData.append('newSubjectRating', this.reviewForm.questions[0].answer);
    formData.append('newInformationRating', this.reviewForm.questions[1].answer);
    formData.append('newConclusionRating', this.reviewForm.questions[2].answer);
    formData.append('manuscriptRating', this.reviewForm.questions[3].answer);
    formData.append('manuscriptOrganisedRating', this.reviewForm.questions[4].answer);
    formData.append('manuscriptOtherInfoRating', this.reviewForm.questions[5].answer);
    formData.append('manuscriptMasterId', this.ManuscriptMasterId);

    this.journalWebApiService.NewReviewersRemarks(formData).subscribe({
      next: (data) => {
        const result = data.item1[0]['returnData'];
        if (result === 'success') {
          Swal.fire({
            title: 'Stored Remarks',
            text: data.item1[0]['msg'],
            icon: 'success',
          }).then(() => {
            this.reviewForm = {
              recommendation: '',
              rating: 0,
              commentsToEditor: '',
              commentsToAuthor: '',
              transferAuthorization: '',
              approvalAction: '',
              questions: this.reviewForm.questions.map((q) => ({ ...q, answer: '' })),
            };
          });
        } else {
          Swal.fire({
            title: 'Some Technical Issue',
            text: result,
            icon: 'error',
          });
        }
      },
      error: () => {
        Swal.fire({
          title: 'Error Occurred',
          text: 'Unable to complete the request. Please try again later.',
          icon: 'error',
        });
      },
    });

    const modalEl = document.getElementById('ReviewerModal');
    if (modalEl) {
      const modal = bootstrap.Modal.getInstance(modalEl);
      modal?.hide();
    }
  }
}

