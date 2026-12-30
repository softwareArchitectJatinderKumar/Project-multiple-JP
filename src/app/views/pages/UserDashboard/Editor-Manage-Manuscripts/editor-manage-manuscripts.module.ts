import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Routes, RouterModule } from '@angular/router';
import { UserEditorManuscriptsComponent } from './editor-manage-manuscripts.component';
import { MaterialModule } from 'src/material.module';

const routes: Routes = [
  {
    path: '',
    component: UserEditorManuscriptsComponent,
  },
];

@NgModule({
  imports: [CommonModule, RouterModule.forChild(routes), MaterialModule],
})
export class UserEditorManuscriptsModule {}

