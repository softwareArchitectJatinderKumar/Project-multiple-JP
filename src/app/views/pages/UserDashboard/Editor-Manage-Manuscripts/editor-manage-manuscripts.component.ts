declare var bootstrap: any;
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { LpujournalbookService } from 'src/app/_services/lpujournalbook.service';

interface Reviewer {
  emailId: string;
  candidateName: string;
  userType: string;
  mobileNumber?: string;
}

interface ExternalReviewer {
  name: string;
  email: string;
  contact: string;
}

interface Manuscript {
  id: number;
  journalId: number;
  journalTitle: string;
  manuScript: string;
  submissionType: string;
  emailId: string;
  reviewerAssigned?: string | null;
  [key: string]: any;
}

interface TableColumn {
  key: keyof Manuscript | 'reviewerStatus' | 'action';
  header: string;
  type: 'data' | 'file' | 'reviewerList' | 'action';
  cssClass?: string;
}

@Component({
  selector: 'app-UserEditorManuscripts',
  templateUrl: './editor-manage-manuscripts.component.html',
  standalone: false,
  styleUrls: ['./editor-manage-manuscripts.component.scss'],
})
export class UserEditorManuscriptsComponent implements OnInit, OnDestroy {
  readonly MAX_INTERNAL_REVIEWERS = 3;
  readonly MAX_EXTERNAL_REVIEWERS = 2;
  readonly SERVER_URL = 'https://files.lpu.in/umsweb/Journal/';
  readonly pageSizeOptions: number[] = [5, 10, 25, 50];

  private subscriptions = new Subscription();

  BookId: any;
  JournalTitle: any = '';
  name: any;
  userId: any;
  userRole: any;
  candidateName: any;
  departmentName: any;
  isLoginFailed: boolean = false;

  EditorData: Manuscript[] = [];
  paginatedEditorData: Manuscript[] = [];
  currentPageEditor: number = 1;
  pageSizeEditor: number = 10;
  totalPagesEditor: number = 1;

  editorTableColumns: TableColumn[] = [
    { key: 'journalTitle', header: 'Journal Title', type: 'data', cssClass: 'd-none d-md-table-cell' },
    { key: 'manuScript', header: 'Manuscript', type: 'data' },
    { key: 'userName', header: 'Submitted By', type: 'data', cssClass: 'd-none d-lg-table-cell' },
    { key: 'submissionType', header: 'Submission Type', type: 'data', cssClass: 'd-none d-lg-table-cell' },
    { key: 'fileUrl', header: 'File', type: 'file' },
    { key: 'reviewerStatus', header: 'Assigned Reviewers', type: 'reviewerList' },
    { key: 'action', header: 'Action', type: 'action' },
  ];

  reviewerList: Reviewer[] = [];
  internalReviewerList: Reviewer[] = [];
  externalReviewerList: Reviewer[] = [];

  reviewerType: 'internal' | 'external' = 'internal';
  selectedReviewerId: string = '';
  internalReviewersList: Reviewer[] = [];
  externalReviewersList: ExternalReviewer[] = [];
  showNewExternalReviewerForm: boolean = false;
  tempExternalUser: ExternalReviewer = { name: '', email: '', contact: '' };
  selectedManuscript: Manuscript | null = null;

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
      this.showEditorData(this.BookId);
      this.loadReviewers(this.BookId);
    } else {
      this.LoginFalied();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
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

  showEditorData(journalId: any) {
    this.subscriptions.add(
      this.journalWebApiService.GetAllMenuScriptForJournalId(journalId).subscribe({
        next: (dataX: any) => {
          this.EditorData = dataX.item1 || [];
          this.calculateTotalPagesEditor();
          this.updatePaginatedDataEditor();
        },
        error: (error: any) => {
          console.error('Error fetching editor manuscripts', error);
        },
      }),
    );
  }

  loadReviewers(journalId: number): void {
    this.subscriptions.add(
      this.journalWebApiService.GetReviewerDetailsForEditors(journalId).subscribe({
        next: (dataX: any) => {
          const allReviewers: Reviewer[] = dataX.item1 || [];
          this.reviewerList = allReviewers;
          this.internalReviewerList = allReviewers.filter(
            (r) => !r.userType || r.userType.toLowerCase() === 'null' || r.userType.toLowerCase() === 'internal',
          );
          this.externalReviewerList = allReviewers.filter(
            (r) => r.userType && r.userType.toLowerCase() === 'external',
          );
        },
        error: () => {
          this.reviewerList = [];
          this.internalReviewerList = [];
          this.externalReviewerList = [];
        },
      }),
    );
  }

  onSelectFileEditorX(fileUrl: string): void {
    if (fileUrl) {
      window.open(this.SERVER_URL + fileUrl, '_blank');
    }
  }

  getAssignmentInfo(row: Manuscript): { displayList: string[]; assigned: boolean; status: string } {
    const assignedData = row.reviewerAssigned;
    const isAssigned = !!assignedData && assignedData.trim().length > 0;
    const displayList = isAssigned
      ? assignedData!.split(',').map((e) => e.trim()).filter((e) => e.length > 0)
      : [];
    return {
      displayList,
      assigned: isAssigned,
      status: isAssigned ? 'Assigned' : 'Pending',
    };
  }

  onTakeActionChange(rowData: Manuscript): void {
    this.selectedManuscript = rowData;
    this.reviewerType = 'internal';
    this.selectedReviewerId = '';
    this.internalReviewersList = [];
    this.externalReviewersList = [];
    this.tempExternalUser = { name: '', email: '', contact: '' };
    this.showNewExternalReviewerForm = false;
  }

  addReviewerFromDropdown(): void {
    if (!this.selectedReviewerId) return;
    const reviewerToAdd = this.reviewerList.find((r) => r.emailId === this.selectedReviewerId);
    if (!reviewerToAdd) return;

    const targetList: (Reviewer | ExternalReviewer)[] =
      this.reviewerType === 'internal' ? this.internalReviewersList : this.externalReviewersList;
    const maxLimit =
      this.reviewerType === 'internal' ? this.MAX_INTERNAL_REVIEWERS : this.MAX_EXTERNAL_REVIEWERS;

    if (targetList.length >= maxLimit) {
      Swal.fire('Limit Reached', `You can assign at most ${maxLimit} ${this.reviewerType} reviewers.`, 'warning');
      return;
    }

    const isDuplicate = targetList.some((r) =>
      this.reviewerType === 'internal'
        ? (r as Reviewer).emailId === reviewerToAdd.emailId
        : (r as ExternalReviewer).email === reviewerToAdd.emailId,
    );
    if (isDuplicate) {
      Swal.fire('Duplicate', 'This reviewer is already selected.', 'warning');
      return;
    }

    if (this.reviewerType === 'internal') {
      this.internalReviewersList.push(reviewerToAdd);
    } else {
      this.externalReviewersList.push({
        name: reviewerToAdd.candidateName,
        email: reviewerToAdd.emailId,
        contact: reviewerToAdd.mobileNumber || '',
      });
    }
    this.selectedReviewerId = '';
  }

  removeInternalReviewer(index: number): void {
    this.internalReviewersList.splice(index, 1);
  }

  removeExternalReviewer(index: number): void {
    this.externalReviewersList.splice(index, 1);
  }

  toggleNewExternalReviewerForm(): void {
    this.showNewExternalReviewerForm = true;
    this.tempExternalUser = { name: '', email: '', contact: '' };
  }

  addNewExternalReviewerFromForm(): void {
    const { name, email, contact } = this.tempExternalUser;
    const manuscript = this.selectedManuscript;

    if (!name || !email || !contact || !manuscript) {
      Swal.fire('Missing Data', 'Please fill all fields and ensure a manuscript is selected.', 'warning');
      return;
    }

    const formData = new FormData();
    formData.append('JournalTitle', this.JournalTitle);
    formData.append('JournalId', this.BookId);
    formData.append('CandidateName', name);
    formData.append('UserEmail', email);
    formData.append('MobileNumber', contact);
    formData.append('UserType', '2');
    formData.append('PasswordText', contact);
    formData.append('SubmittedBy', manuscript.emailId);
    formData.append('AuthorEmailId', manuscript.emailId);
    formData.append('RecordId', manuscript.id.toString());

    this.closeModal(false);
    Swal.fire({
      title: 'Adding New Reviewer...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    this.subscriptions.add(
      this.journalWebApiService.AssignExternalReviewerForJournal(formData).subscribe({
        next: (res: any) => {
          const msg = res.item1?.[0]?.['msg'] || '';
          if (msg === 'Success') {
            Swal.fire({
              title: 'Reviewer Account Created',
              text: `Account created for ${name}. Reloading updated reviewer list...`,
              icon: 'success',
            }).then(() => window.location.reload());
          } else {
            Swal.fire('Account Creation Failed', msg || 'Unknown error occurred.', 'error');
            this.closeModal(true);
          }
        },
        error: () => {
          Swal.fire('Error', 'Failed to create external reviewer account.', 'error');
          this.closeModal(true);
        },
      }),
    );
  }

  assignReviewer(): void {
    if (!this.selectedManuscript) return;
    if (this.reviewerType === 'internal' && this.internalReviewersList.length === 0) {
      Swal.fire('No Reviewer', 'Please add at least one internal reviewer.', 'warning');
      return;
    }
    if (this.reviewerType === 'external' && this.externalReviewersList.length === 0) {
      Swal.fire('No Reviewer', 'Please add at least one external reviewer.', 'warning');
      return;
    }
    const finalEmails =
      this.reviewerType === 'internal'
        ? this.internalReviewersList.map((r) => r.emailId)
        : this.externalReviewersList.map((r) => r.email);
    this.handleFinalAssignment(finalEmails);
  }

  private handleFinalAssignment(emails: string[]): void {
    const finalAssignedTo = emails.join(',');
    const { id, journalTitle, manuScript, submissionType, emailId } = this.selectedManuscript!;

    const formData = new FormData();
    formData.append('JournalId', this.BookId);
    formData.append('MultipleAssignedTo', finalAssignedTo);
    formData.append('SubmittedBy', emailId);
    formData.append('RecordId', id.toString());
    formData.append('JournalTitle', journalTitle);
    formData.append('Manuscript', manuScript);
    formData.append('SubmissionType', submissionType);

    Swal.fire({
      title: 'Assigning Reviewers...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    this.subscriptions.add(
      this.journalWebApiService.AssignNewReviewerForJournal(formData).subscribe({
        next: (data) => {
          Swal.close();
          const result = data.item1?.[0]?.['returnData'];
          if (result === 'success') {
            this.closeModal(false);
            Swal.fire('Reviewers Assigned', 'The assignment was successfully completed.', 'success').then(() => {
              this.showEditorData(this.BookId);
            });
          } else {
            Swal.fire('Assignment Failed', data.item1?.[0]?.['msg'] || 'Reviewer assignment failed.', 'error');
          }
        },
        error: () => {
          Swal.close();
          Swal.fire('Error', 'Unable to complete the assignment request.', 'error');
        },
      }),
    );
  }

  onDeleteAction(rowData: any) {
    Swal.fire({
      title: 'Disapproval reason',
      input: 'text',
      showCancelButton: true,
    }).then((result) => {
      if (result.value) {
        const formData = new FormData();
        formData.append('RecordId', rowData['id']);
        formData.append('DisapprovalReason', result.value);
        formData.append('UpdatedBy', rowData['emailId']);
        this.journalWebApiService.UpdateManuscript(formData).subscribe({
          next: (data: any) => {
            if (data.item1?.[0]?.msg === 'success') {
              Swal.fire('Action Applied!', '', 'success').then(() => this.showEditorData(this.BookId));
            } else {
              Swal.fire('Action Failed!', '', 'error');
            }
          },
          error: () => Swal.fire('Action Failed!', '', 'error'),
        });
      }
    });
  }

  private closeModal(reopen: boolean = false): void {
    const modalElement = document.getElementById('assignReviewerModal');
    if (modalElement) {
      const modal = bootstrap.Modal.getInstance(modalElement);
      if (modal) {
        modal.hide();
        if (reopen) {
          setTimeout(() => new bootstrap.Modal(modalElement).show(), 500);
        }
      }
    }
  }

  calculateTotalPagesEditor() {
    this.totalPagesEditor = Math.ceil(this.EditorData.length / this.pageSizeEditor) || 1;
    if (this.currentPageEditor > this.totalPagesEditor) this.currentPageEditor = this.totalPagesEditor;
    if (this.currentPageEditor < 1) this.currentPageEditor = 1;
  }

  updatePaginatedDataEditor() {
    const startIndex = (this.currentPageEditor - 1) * this.pageSizeEditor;
    this.paginatedEditorData = this.EditorData.slice(startIndex, startIndex + this.pageSizeEditor);
  }

  onPageSizeChange(newSize: number): void {
    this.pageSizeEditor = Number(newSize);
    this.calculateTotalPagesEditor();
    this.updatePaginatedDataEditor();
  }

  nextPageEditor() {
    if (this.currentPageEditor < this.totalPagesEditor) {
      this.currentPageEditor++;
      this.updatePaginatedDataEditor();
    }
  }

  previousPageEditor() {
    if (this.currentPageEditor > 1) {
      this.currentPageEditor--;
      this.updatePaginatedDataEditor();
    }
  }
}

