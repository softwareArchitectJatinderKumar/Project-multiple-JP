import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Routes, RouterModule } from '@angular/router';
import { UserEditorRemarksComponent } from './editor-reviewers-remarks.component';
import { MaterialModule } from 'src/material.module';

const routes: Routes = [
  {
    path: '',
    component: UserEditorRemarksComponent,
  },
];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes), MaterialModule],
})
export class UserEditorRemarksModule {}

