import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Routes, RouterModule } from '@angular/router';
import { UserReviewerManuscriptsComponent } from './reviewer-manuscripts.component';
import { MaterialModule } from 'src/material.module';

const routes: Routes = [
  {
    path: '',
    component: UserReviewerManuscriptsComponent,
  },
];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes), MaterialModule],
})
export class UserReviewerManuscriptsModule {}

