package com.blog.store.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ContactMessageRequest {

    @NotBlank(message = "Nome é obrigatório")
    @Size(min = 2, max = 200, message = "Nome deve ter entre 2 e 200 caracteres")
    private String name;

    @NotBlank(message = "Email é obrigatório")
    @Email(message = "Email inválido")
    @Size(max = 200, message = "Email deve ter no máximo 200 caracteres")
    private String email;

    @NotBlank(message = "Assunto é obrigatório")
    @Size(min = 2, max = 100, message = "Assunto deve ter entre 2 e 100 caracteres")
    private String subject;

    @NotBlank(message = "Mensagem é obrigatória")
    @Size(min = 10, max = 5000, message = "Mensagem deve ter entre 10 e 5000 caracteres")
    private String message;
}
