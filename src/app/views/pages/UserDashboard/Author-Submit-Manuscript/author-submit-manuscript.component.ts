import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import * as JSZip from 'jszip';
import { saveAs } from 'file-saver';
import Swal from 'sweetalert2';
import { LpujournalbookService } from 'src/app/_services/lpujournalbook.service';

@Component({
  selector: 'app-UserAuthorSubmit',
  templateUrl: './author-submit-manuscript.component.html',
  standalone: false,
  styleUrls: ['./author-submit-manuscript.component.scss'],
})
export class UserAuthorSubmitComponent implements OnInit {
  BookId: any;
  JournalId: any = '';
  JournalTitle: any = '';
  JournalSubTitle: any;
  name: any;
  bookData: any;
  JournalDetails: any;
  EditorInChief: any;
  AuthorEmailId: any;
  NewIdForJournal: any;
  detailsArray: any;

  userId: any;
  userRole: any;
  candidateName: any;
  departmentName: any;
  supervisorName: any;
  isLoginFailed: boolean = false;

  scriptUploadForm!: FormGroup;
  submitted: boolean = false;
  submissionType: string = '';
  fileData: File | null = null;
  fileName: any;
  FileData: any;
  fileStatus: boolean = false;
  selectedFiles: File[] = [];
  generatedFile: Blob | null = null;
  cartItems: any[] = [];
  IsUploading: boolean = false;
  hasAddedFirstDocument: boolean = false;
  savedTitle: string = '';
  savedManuScriptType: string = 'Select';
  savedSubmissionType: string = 'Select';

  AllManuScriptType: any;
  AllSubItemTypes: any;
  AllSubmissionTypes: any;

  ManuScriptTypes = [
    { ManuScriptId: 1, ManuScriptType: 'Research Paper' },
    { ManuScriptId: 2, ManuScriptType: 'Review Paper' },
    { ManuScriptId: 3, ManuScriptType: 'Short Communication' },
    { ManuScriptId: 4, ManuScriptType: 'Specialised Paper' },
  ];
  SubmissionTypes = [
    { SubmissionTypeId: 1, SubmissionType: 'Manuscript' },
    { SubmissionTypeId: 2, SubmissionType: 'Revised' },
  ];
  SubItemType = [
    { SubmissionTypeId: 1, SubItemType: 'Cover Letter' },
    { SubmissionTypeId: 2, SubItemType: 'Title Page' },
    { SubmissionTypeId: 3, SubItemType: 'Highlights' },
    { SubmissionTypeId: 4, SubItemType: 'Manuscript File' },
    { SubmissionTypeId: 5, SubItemType: 'Table' },
    { SubmissionTypeId: 6, SubItemType: 'Figures' },
    { SubmissionTypeId: 7, SubItemType: 'Supplementary Material' },
    { SubmissionTypeId: 8, SubItemType: 'Conflicts of Intense' },
    { SubmissionTypeId: 9, SubItemType: 'Response to Reviewer' },
  ];

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private cookieService: CookieService,
    private journalWebApiService: LpujournalbookService,
  ) {}

  ngOnInit(): void {
    const bookId: any = (this.BookId = this.route.snapshot.params['Id']);
    const name: any = (this.name = this.route.snapshot.params['name']);
    this.checkUserLogin();

    if (bookId && !this.isLoginFailed) {
      this.BookId = bookId;
      this.JournalId = bookId;
      this.JournalTitle = (name || '').replace(/-/g, ' ');
      this.GetJournalDetailsAbout(this.BookId);
    } else {
      this.LoginFalied();
    }

    this.LoadForm();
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
        this.supervisorName = retrievedCookies.SupervisorName;
        this.departmentName = retrievedCookies.DepartmentName;
        this.candidateName = retrievedCookies.CandidateName;
        this.isLoginFailed = false;
      } catch (error) {
        this.isLoginFailed = true;
      }
    } else {
      this.isLoginFailed = true;
      this.LoginFalied();
    }
  }

  LoadForm() {
    this.scriptUploadForm = this.fb.group({
      journalTitle: [this.JournalTitle],
      journalId: [this.JournalId],
      ManuScriptTitle: ['', Validators.required],
      ManuScriptType: ['Select', Validators.required],
      SubmissionType: ['Select', Validators.required],
      SubItemType: ['Select'],
      file: [null, Validators.required],
    });
  }

  GetJournalDetailsAbout(JournalId: any): void {
    this.journalWebApiService.GetJournalDetailsforAboutPage(JournalId).subscribe({
      next: (response) => {
        if (response.item1 && response.item1.length > 0) {
          this.bookData = response.item1[0];
          this.JournalDetails = this.bookData['journalDetails'];
          this.EditorInChief = this.bookData?.editorName;
          this.AuthorEmailId = this.bookData?.authorEmailId;
          this.JournalSubTitle = this.bookData?.subTitle;
          this.extractDetails();
        } else {
          this.bookData = [];
        }
      },
      error: () => {
        this.bookData = [];
      },
    });
  }

  extractDetails() {
    if (!this.JournalDetails) return;
    const items = this.JournalDetails.split('#').map((item: string) => item.trim());
    this.detailsArray = items.map((item: string) => {
      const [key, value] = item.split(':').map((part) => part.trim());
      if (key === 'Journal Id') {
        this.NewIdForJournal = value;
      }
      return { key, value };
    });
  }

  onSubmissionTypeChange(event: any) {
    this.submissionType = event.target.value;
    const subItemTypeControl = this.scriptUploadForm.get('SubItemType');
    if (this.submissionType === 'Manuscript') {
      subItemTypeControl?.setValidators([Validators.required]);
    } else {
      subItemTypeControl?.clearValidators();
    }
    subItemTypeControl?.updateValueAndValidity();
  }

  onFileSelected(event: any): void {
    const reader = new FileReader();
    const target = event.target as HTMLInputElement;
    const file: File | null = (target.files as FileList)[0] || null;
    if (file) {
      if (file.size > 54991576) {
        Swal.fire({
          title: 'File size exceeds 25MB. Please upload a smaller file.',
          text: 'Invalid File size',
          icon: 'warning',
        });
        target.value = '';
        this.fileData = null;
        this.fileStatus = false;
        return;
      }

      const fileNameRegex = /^[a-zA-Z0-9._-]+$/;
      if (!fileNameRegex.test(file.name)) {
        const validFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const modifiedFile = new File([file], validFileName, { type: file.type });
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(modifiedFile);
        target.files = dataTransfer.files;
        this.fileData = modifiedFile;
        this.fileName = validFileName;
      } else {
        this.fileData = file;
        this.fileName = file.name;
      }

      reader.readAsDataURL(this.fileData);
      reader.onload = () => {
        const result = reader.result as string;
        const resultArray = result.split(',');
        this.FileData = resultArray[1];
        this.fileStatus = true;
      };

      this.selectedFiles.push(file);
    } else {
      this.fileData = null;
      this.fileStatus = false;
    }
  }

  isSubItemUsed(subItemType: string): boolean {
    return this.cartItems.some(
      (item) =>
        item.SubmissionType === 'Manuscript' &&
        item.SubItemType === subItemType,
    );
  }

  get allSubItemsAdded(): boolean {
    if (this.submissionType !== 'Manuscript') {
      return false;
    }
    return this.SubItemType.every((item) => this.isSubItemUsed(item.SubItemType));
  }

  onSubmit() {
    this.submitted = true;
    if (this.scriptUploadForm.invalid) {
      return;
    }
    if (this.allSubItemsAdded) {
      Swal.fire({
        title: 'All Sub Item Types Added',
        text: 'All available Sub Item Types have already been attached.',
        icon: 'info',
      });
      return;
    }

    const currentVal = this.scriptUploadForm.getRawValue();
    if (
      currentVal.SubmissionType === 'Manuscript' &&
      currentVal.SubItemType !== 'Select' &&
      this.isSubItemUsed(currentVal.SubItemType)
    ) {
      Swal.fire({
        title: 'Duplicate Sub Item Type',
        text: `"${currentVal.SubItemType}" has already been added.`,
        icon: 'warning',
      });
      return;
    }

    // Remember Manuscript Title, Manuscript Type, Submission Type
    this.hasAddedFirstDocument = true;
    this.savedTitle = currentVal.ManuScriptTitle;
    this.savedManuScriptType = currentVal.ManuScriptType;
    this.savedSubmissionType = currentVal.SubmissionType;

    this.cartItems.push(currentVal);

    // Reset only SubItemType and file while preserving remembered fields
    this.scriptUploadForm.patchValue({
      ManuScriptTitle: this.savedTitle,
      ManuScriptType: this.savedManuScriptType,
      SubmissionType: this.savedSubmissionType,
      SubItemType: 'Select',
      file: null,
    });
    this.submissionType = this.savedSubmissionType;
    this.fileData = null;
    this.fileName = null;
    this.FileData = null;
    this.fileStatus = false;
    this.submitted = false;

    const fileInput = document.getElementById('File') as HTMLInputElement | null;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  removeFromCart(index: number) {
    this.cartItems.splice(index, 1);
    this.selectedFiles.splice(index, 1);
    if (this.cartItems.length === 0) {
      this.hasAddedFirstDocument = false;
      this.savedTitle = '';
      this.savedManuScriptType = 'Select';
      this.savedSubmissionType = 'Select';
      this.generatedFile = null;
    }
  }

  getFileName(filePath: string): string {
    if (!filePath) return '';
    return filePath.split('\\').pop()?.split('/').pop() || '';
  }

  generateZip() {
    const zip = new JSZip();
    this.selectedFiles.forEach((file) => {
      zip.file(file.name, file);
    });
    zip.generateAsync({ type: 'blob' }).then((content) => {
      this.generatedFile = content;
      saveAs(content, 'merged-files.zip');
      Swal.fire({
        title: 'ZIP Generated',
        text: 'You can now click Submit Manuscript to upload.',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false,
      });
    });
  }

  uploadFile() {
    if (!Array.isArray(this.cartItems) || this.cartItems.length === 0) {
      Swal.fire({
        title: 'Cart is Empty',
        text: 'Please add at least one manuscript before uploading.',
        icon: 'warning',
      });
      return;
    }

    if (!this.generatedFile) {
      Swal.fire({
        title: 'ZIP Required',
        text: 'Please generate the ZIP archive before submitting.',
        icon: 'warning',
      });
      return;
    }

    this.IsUploading = true;
    const fileName = this.userId + 'Manuscript-Requests-Files.zip';

    if (this.generatedFile.size > 54991576) {
      this.IsUploading = false;
      Swal.fire({
        title: 'File size exceeds 50MB. Please upload a smaller file.',
        text: 'Invalid File size',
        icon: 'warning',
      });
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(this.generatedFile);
    reader.onload = () => {
      const result = reader.result as string;
      const resultArray = result.split(',');
      this.FileData = resultArray[1];
      this.fileStatus = true;

      this.AllManuScriptType = this.cartItems.map((item) => item.ManuScriptType || 'NA').join(',');
      this.AllSubItemTypes = this.cartItems.map((item) => (item.SubItemType === 'Select' ? 'NA' : item.SubItemType)).join(',');
      this.AllSubmissionTypes = this.cartItems.map((item) => item.SubmissionType || 'NA').join(',');

      const startTime = new Date().getTime();
      const formData = new FormData();
      formData.append('JournalId', this.JournalId);
      formData.append('JournalTitle', this.JournalTitle);
      formData.append('ManuScriptType', this.AllManuScriptType);
      formData.append('SubmissionType', this.AllSubmissionTypes);
      formData.append('SubItemType', this.AllSubItemTypes);
      formData.append('UserId', this.userId);
      formData.append('EditorInchief', this.EditorInChief);
      formData.append('FileUrl', fileName);
      formData.append('Filex', this.generatedFile!, fileName);
      formData.append('File', this.FileData);
      formData.append('AuthorEmailId', this.AuthorEmailId);

      this.journalWebApiService.AddNewJournalMenuScriptData(formData).subscribe({
        next: (data) => {
          const resultMsg = data.item1[0]['msg'];
          const elapsed = new Date().getTime() - startTime;
          const remainingDelay = Math.max(1500 - elapsed, 0);

          setTimeout(() => {
            this.IsUploading = false;
            if (resultMsg === 'OK') {
              Swal.fire({
                title: 'Manuscripts Uploaded Successfully',
                text: 'Your manuscripts have been saved successfully.',
                icon: 'success',
              }).then(() => {
                this.cartItems = [];
                this.selectedFiles = [];
                this.generatedFile = null;
                this.hasAddedFirstDocument = false;
                this.savedTitle = '';
                this.savedManuScriptType = 'Select';
                this.savedSubmissionType = 'Select';
                this.submissionType = '';
                this.LoadForm();
              });
            } else {
              Swal.fire({
                title: 'Error Uploading Manuscripts Failed',
                icon: 'error',
              });
            }
          }, remainingDelay);
        },
        error: () => {
          this.IsUploading = false;
          Swal.fire({
            title: 'Error Occurred',
            text: 'Unable to complete the request. Please try again later.',
            icon: 'error',
          });
        },
      });
    };
  }
}

